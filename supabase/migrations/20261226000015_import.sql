-- Fase 10 · Migración. Importa clientes, facturas, líneas, cobros y gastos históricos de un negocio (v1, Notion o CSV).
-- - La vista previa ejecuta la importación completa y la revierte: enseña exactamente lo que pasará (D-067).
-- - Nada existente se cambia: lo que ya está se omite y se explica. Repetir una importación solo añade lo nuevo.
-- - Lo que falta en el origen no se inventa: un cobro sin fecha queda sin fecha y fuera del flujo de caja (D-068).
-- - Deshacer anula y audita, nunca borra una factura emitida ni un cobro (D-069).

-- ───────────────────────── tablas

create table public.import_batches (
  id                   uuid primary key default gen_random_uuid(),
  organization_id      uuid not null,
  business_id          uuid not null,
  source               text not null check (source in ('v1', 'notion', 'csv')),
  label                text not null check (length(btrim(label)) between 1 and 120),
  status               text not null default 'applied' check (status in ('applied', 'reverted')),
  counts               jsonb not null default '{}'::jsonb,
  reconciliation       jsonb not null default '{}'::jsonb,  -- origen frente a sistema, al terminar de importar
  previous_next_number int,                                 -- numeración antes de importar, para poder deshacer
  created_by           uuid references auth.users(id) on delete set null,
  created_at           timestamptz not null default now(),
  reverted_at          timestamptz,
  reverted_by          uuid references auth.users(id) on delete set null,
  revert_reason        text,
  unique (business_id, id),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict,
  check (status <> 'reverted' or (reverted_at is not null and revert_reason is not null))
);
create index import_batches_list on public.import_batches (business_id, created_at desc);

create table public.import_rows (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id     uuid not null,
  batch_id        uuid not null,
  source          text not null,
  kind            text not null check (kind in ('client', 'invoice', 'line', 'payment', 'expense')),
  row_number      int not null,
  external_id     text,             -- identificador en el origen: evita importar dos veces lo mismo
  original        jsonb not null,   -- la fila tal como venía en el archivo
  data            jsonb not null,   -- los campos ya asignados
  outcome         text not null check (outcome in ('imported', 'skipped', 'failed', 'reverted')),
  message         text,
  entity_id       uuid,
  foreign key (business_id, batch_id) references public.import_batches (business_id, id) on delete restrict
);
create index import_rows_batch on public.import_rows (batch_id, kind, lower(external_id));
create unique index import_rows_once on public.import_rows (business_id, source, kind, lower(external_id))
  where outcome = 'imported' and external_id is not null;
create index import_rows_number on public.import_rows (business_id, source, lower(data->>'number')) where outcome = 'imported' and kind = 'invoice';

alter table public.invoices
  add column import_batch_id    uuid,
  add column import_reverted_at timestamptz,
  add constraint invoices_import_fk foreign key (business_id, import_batch_id) references public.import_batches (business_id, id);
alter table public.payments
  add column import_batch_id    uuid,
  add column import_reverted_at timestamptz,
  add constraint payments_import_fk foreign key (business_id, import_batch_id) references public.import_batches (business_id, id);
alter table public.expenses
  add column import_batch_id    uuid,
  add column import_reverted_at timestamptz,
  add constraint expenses_import_fk foreign key (business_id, import_batch_id) references public.import_batches (business_id, id);
create index invoices_import on public.invoices (import_batch_id) where import_batch_id is not null;
create index payments_import on public.payments (import_batch_id) where import_batch_id is not null;
create index expenses_import on public.expenses (import_batch_id) where import_batch_id is not null;

-- Un cobro importado puede no tener fecha conocida; uno registrado aquí, nunca.
alter table public.payments
  alter column payment_date drop not null,
  add constraint payments_date_known check (payment_date is not null or import_batch_id is not null);

-- Una factura importada puede no tener vencimiento en el origen; una emitida aquí, siempre.
do $$
declare c text;
begin
  select conname into strict c from pg_constraint
  where conrelid = 'public.invoices'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%issued_at IS NOT NULL%';
  execute format('alter table public.invoices drop constraint %I', c);
end $$;
alter table public.invoices add constraint invoices_issued_complete check (
  status = 'draft' or (invoice_number is not null and sequence_number is not null and issue_date is not null
                       and issued_at is not null and (due_date is not null or import_batch_id is not null)));

-- El número de una importación deshecha queda libre: la copia anulada no lo ocupa.
alter table public.invoices drop constraint invoices_business_id_invoice_number_key;
alter table public.invoices drop constraint invoices_business_id_sequence_number_key;
create unique index invoices_number_unique on public.invoices (business_id, invoice_number) where import_reverted_at is null;
create unique index invoices_sequence_unique on public.invoices (business_id, sequence_number) where import_reverted_at is null;

create trigger audit after insert or update or delete on public.import_batches for each row execute function private.audit_row();
create trigger immutable before delete on public.import_batches for each row execute function private.reject_change();
create trigger immutable before delete on public.import_rows for each row execute function private.reject_change();

alter table public.import_batches enable row level security;
alter table public.import_rows    enable row level security;
create policy read_import_batches on public.import_batches for select to authenticated
  using (business_id in (select private.business_ids('import.run')));
create policy read_import_rows on public.import_rows for select to authenticated
  using (business_id in (select private.business_ids('import.run')));
revoke all on public.import_batches, public.import_rows from public, anon, authenticated;
grant select on public.import_batches, public.import_rows to authenticated;

-- ───────────────────────── funciones que ahora conocen lo importado

-- Una factura importada puede marcarse como deshecha al anularse (o ya anulada).
create or replace function private.guard_invoice() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.status <> 'draft' then raise exception 'Una factura emitida no se elimina: se anula'; end if;
    return old;
  end if;
  if old.status = 'draft' then
    if new.status = 'void' then raise exception 'Un borrador no se anula: se elimina'; end if;
    return new;
  end if;
  if old.status = 'issued' and new.status = 'void' and (new.import_reverted_at is null or old.import_batch_id is not null)
     and (to_jsonb(new) - array['status', 'voided_at', 'voided_by', 'void_reason', 'updated_at', 'import_reverted_at'])
       = (to_jsonb(old) - array['status', 'voided_at', 'voided_by', 'void_reason', 'updated_at', 'import_reverted_at']) then
    return new;
  end if;
  if old.status = 'void' and old.import_batch_id is not null and old.import_reverted_at is null
     and (to_jsonb(new) - array['import_reverted_at', 'updated_at']) = (to_jsonb(old) - array['import_reverted_at', 'updated_at']) then
    return new;
  end if;
  if old.current_snapshot_id is null and new.current_snapshot_id is not null
     and (to_jsonb(new) - array['current_snapshot_id', 'updated_at'])
       = (to_jsonb(old) - array['current_snapshot_id', 'updated_at']) then
    return new;
  end if;
  raise exception 'Una factura emitida no se puede modificar';
end $$;

-- Lo mismo para un cobro importado.
create or replace function private.guard_payment() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then raise exception 'Un cobro no se elimina: se anula'; end if;
  if old.status = 'void' and old.import_batch_id is not null and old.import_reverted_at is null
     and (to_jsonb(new) - array['import_reverted_at', 'updated_at']) = (to_jsonb(old) - array['import_reverted_at', 'updated_at']) then
    return new;
  end if;
  if old.status = 'confirmed' and new.status = 'void' and (new.import_reverted_at is null or old.import_batch_id is not null)
     and (to_jsonb(new) - array['status', 'voided_at', 'voided_by', 'void_reason', 'updated_at', 'import_reverted_at'])
       = (to_jsonb(old) - array['status', 'voided_at', 'voided_by', 'void_reason', 'updated_at', 'import_reverted_at']) then
    if exists (select 1 from public.payment_allocations where payment_id = old.id and status = 'active') then
      raise exception 'Revierte las asignaciones antes de anular el cobro';
    end if;
    return new;
  end if;
  raise exception 'Un cobro registrado no se modifica: revierte sus asignaciones o anúlalo';
end $$;

-- El número de una importación deshecha no cuenta como usado.
create or replace function public.set_invoice_sequence(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_bus    uuid := private.txt(p, 'business_id')::uuid;
  v_next   text := private.txt(p, 'next_number');
  v_reason text := private.txt(p, 'reason');
  v_org    uuid;
  v_old    int;
  v_used   int;
begin
  perform private.require_permission(v_bus, 'invoice_sequence.manage');
  if v_next is null or v_next !~ '^[1-9]\d{0,7}$' then raise exception 'El número debe ser un entero mayor que cero'; end if;
  if v_reason is null or length(v_reason) < 3 then raise exception 'Escribe el motivo del cambio'; end if;
  select organization_id into v_org from public.businesses where id = v_bus;

  insert into public.invoice_sequences (business_id, organization_id) values (v_bus, v_org)
  on conflict (business_id) do nothing;
  select next_number into v_old from public.invoice_sequences where business_id = v_bus for update;
  select coalesce(max(sequence_number), 0) into v_used from public.invoices where business_id = v_bus and import_reverted_at is null;
  if v_next::int <= v_used then
    raise exception 'El próximo número debe ser mayor que el último emitido (%)', v_used;
  end if;
  update public.invoice_sequences set next_number = v_next::int where business_id = v_bus;

  insert into public.audit_logs (organization_id, business_id, actor_user_id, action, entity_type, old_values, new_values, reason)
  values (v_org, v_bus, auth.uid(), 'update', 'invoice_sequences',
          jsonb_build_object('next_number', v_old), jsonb_build_object('next_number', v_next::int), left(v_reason, 500));
  return jsonb_build_object('business_id', v_bus, 'next_number', v_next::int);
end $$;

-- No enseña las copias de una importación deshecha.
create or replace function public.list_invoices(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_org    uuid := private.txt(p, 'organization_id')::uuid;
  v_bus    uuid := private.txt(p, 'business_id')::uuid;
  v_client uuid := private.txt(p, 'client_id')::uuid;
  v_end    uuid := private.txt(p, 'end_client_id')::uuid;
  v_status text := coalesce(private.txt(p, 'status'), 'all');
  v_q      text := private.txt(p, 'q');
  v_size   int  := coalesce(private.txt(p, 'page_size')::int, 25);
  v_page   int  := greatest(coalesce(private.txt(p, 'page')::int, 1), 1);
  v_like   text;
  v_ids    uuid[];
  v_today  date;
  v_total  int;
  v_items  jsonb;
  v_summary jsonb;
begin
  perform private.require_session();
  if v_size not in (10, 25, 50) then v_size := 25; end if;
  if v_status not in ('all', 'draft', 'pending', 'overdue', 'paid', 'void') then
    raise exception 'El filtro de estado no es válido';
  end if;
  if v_q is not null then
    v_like := '%' || replace(replace(replace(left(v_q, 100), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;

  v_ids := array(select id from public.businesses
                 where organization_id = v_org
                   and id in (select private.business_ids('invoices.read'))
                   and id in (select private.business_ids('invoices.read_amounts')));
  if v_bus is not null then
    v_ids := array(select x from unnest(v_ids) x where x = v_bus);
  end if;
  if cardinality(v_ids) = 0 then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'invoices.read';
  end if;
  v_today := private.today(v_org);

  with base as (
    select i.*, c.name as client_name, cur.decimal_places as d, private.invoice_applied(i.id) as paid
    from public.invoices i
    join public.clients c on c.id = i.client_id
    join public.currencies cur on cur.code = i.currency
    where i.business_id = any (v_ids) and i.import_reverted_at is null
      and (v_client is null or i.client_id = v_client)
      and (v_end is null or exists (
             select 1 from public.invoice_items it where it.invoice_id = i.id and it.end_client_id = v_end))
  ), derived as (
    select base.*,
           case when status = 'issued' then total - paid else 0 end as balance,
           coalesce(status = 'issued' and total - paid > 0 and due_date < v_today, false) as overdue
    from base
  ), filtered as (
    select * from derived f
    where (v_like is null or f.invoice_number ilike v_like or f.client_name ilike v_like)
      and case v_status
            when 'draft' then f.status = 'draft'
            when 'void' then f.status = 'void'
            when 'pending' then f.status = 'issued' and f.balance > 0
            when 'overdue' then f.overdue
            when 'paid' then f.status = 'issued' and f.balance = 0
            else true
          end
  ), ordered as (
    select f.*, row_number() over (order by (f.status = 'draft') desc, f.issue_date desc nulls first,
                                            f.sequence_number desc nulls first, f.created_at desc, f.id) as ord
    from filtered f
  )
  select
    (select count(*)::int from ordered),
    (select coalesce(jsonb_agg(jsonb_build_object(
        'id', o.id, 'business_id', o.business_id, 'client_id', o.client_id, 'client_name', o.client_name,
        'number', o.invoice_number, 'status', o.status, 'overdue', o.overdue,
        'issue_date', o.issue_date, 'due_date', o.due_date,
        'service_period_start', o.service_period_start, 'service_period_end', o.service_period_end,
        'currency', o.currency, 'total', round(o.total, o.d)::text,
        'paid', round(o.paid, o.d)::text, 'balance', round(o.balance, o.d)::text
      ) order by o.ord), '[]'::jsonb)
     from ordered o where o.ord > (v_page - 1) * v_size and o.ord <= v_page * v_size),
    -- Por cobrar y vencido, cada moneda por separado (nunca se suman monedas distintas).
    (select coalesce(jsonb_agg(jsonb_build_object(
        'currency', s.currency, 'receivable', s.receivable, 'overdue', s.overdue) order by s.currency), '[]'::jsonb)
     from (select d2.currency, round(sum(d2.balance), max(d2.d))::text as receivable,
                  round(coalesce(sum(d2.balance) filter (where d2.overdue), 0), max(d2.d))::text as overdue
           from derived d2 where d2.status = 'issued' and d2.balance > 0 group by d2.currency) s)
  into v_total, v_items, v_summary;

  return jsonb_build_object('items', v_items, 'total', v_total, 'page', v_page, 'page_size', v_size,
                            'summary', v_summary);
end $$;

-- Sin vencimiento no hay mora.
create or replace function public.get_invoice(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  i public.invoices; d int; v_paid numeric; v_balance numeric; v_share boolean; v_payments boolean;
begin
  perform private.require_session();
  select * into i from public.invoices where id = p_id;
  if i.id is null or not (private.has_permission(i.business_id, 'invoices.read')
                          and private.has_permission(i.business_id, 'invoices.read_amounts')) then
    raise exception 'Esa factura no existe o no tienes acceso' using errcode = '42501';
  end if;
  select decimal_places into d from public.currencies where code = i.currency;
  v_paid := private.invoice_applied(i.id);
  v_balance := case when i.status = 'issued' then i.total - v_paid else 0 end;
  v_share := private.has_permission(i.business_id, 'invoices.share_public');
  v_payments := private.has_permission(i.business_id, 'payments.read');

  return jsonb_build_object(
    'id', i.id, 'organization_id', i.organization_id, 'business_id', i.business_id, 'client_id', i.client_id,
    'status', i.status, 'version', i.version, 'number', i.invoice_number, 'currency', i.currency,
    'snapshot_id', i.current_snapshot_id,
    'issue_date', i.issue_date, 'due_date', i.due_date,
    'service_period_start', i.service_period_start, 'service_period_end', i.service_period_end,
    'invoice_discount', round(i.invoice_discount, d)::text, 'total', round(i.total, d)::text,
    'paid', round(v_paid, d)::text, 'balance', round(v_balance, d)::text,
    'overdue', coalesce(i.status = 'issued' and v_balance > 0 and i.due_date < private.today(i.organization_id), false),
    'contract_number', i.contract_number,
    'notes', i.notes, 'terms', i.terms, 'internal_notes', i.internal_notes,
    'created_at', i.created_at, 'issued_at', i.issued_at, 'voided_at', i.voided_at, 'void_reason', i.void_reason,
    'items', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'end_client_id', it.end_client_id, 'end_client_name', e.name, 'service_id', it.service_id,
        'item_type', it.item_type, 'description', it.description,
        'quantity', trim_scale(it.quantity)::text, 'unit_price', round(it.unit_price, d)::text,
        'line_discount', round(it.line_discount, d)::text, 'drive_url', it.drive_url, 'notes', it.notes,
        'service_period_start', it.service_period_start, 'service_period_end', it.service_period_end
      ) order by it.sort_order), '[]'::jsonb)
      from public.invoice_items it left join public.clients e on e.id = it.end_client_id
      where it.invoice_id = i.id),
    'tax_rate_ids', (
      select coalesce(jsonb_agg(t.tax_rate_id), '[]'::jsonb) from public.invoice_taxes t where t.invoice_id = i.id),
    'document', coalesce((select s.payload from public.invoice_snapshots s where s.id = i.current_snapshot_id),
                         private.invoice_document(i)),
    'links', case when v_share then (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', l.id, 'created_at', l.created_at, 'expires_at', l.expires_at, 'revoked_at', l.revoked_at,
        'last_accessed_at', l.last_accessed_at, 'access_count', l.access_count,
        'active', i.status = 'issued' and l.revoked_at is null and l.expires_at > now()
      ) order by l.created_at desc), '[]'::jsonb)
      from public.public_invoice_links l where l.invoice_id = i.id) else '[]'::jsonb end,
    -- Cobros aplicados (activos y revertidos), solo para quien puede ver pagos.
    'allocations', case when v_payments then (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', a.id, 'payment_id', a.payment_id, 'payment_date', pay.payment_date, 'method_name', m.name,
        'reference', pay.reference, 'payment_currency', pay.currency,
        'amount_from_payment', round(a.amount_from_payment, pc.decimal_places)::text,
        'amount_applied', round(a.amount_applied, d)::text,
        'rate_used', case when a.rate_used is null then null else trim_scale(a.rate_used)::text end,
        'status', a.status, 'reversed_at', a.reversed_at, 'reverse_reason', a.reverse_reason
      ) order by pay.payment_date, a.created_at), '[]'::jsonb)
      from public.payment_allocations a
      join public.payments pay on pay.id = a.payment_id
      join public.currencies pc on pc.code = pay.currency
      left join public.payment_methods m on m.id = pay.method_id
      where a.invoice_id = i.id) else '[]'::jsonb end,
    'can', jsonb_build_object(
      'edit', i.status = 'draft' and private.has_permission(i.business_id, 'invoices.write_draft'),
      'delete', i.status = 'draft' and private.has_permission(i.business_id, 'invoices.delete_draft'),
      'issue', i.status = 'draft' and private.has_permission(i.business_id, 'invoices.issue'),
      'void', i.status = 'issued' and v_paid = 0 and private.has_permission(i.business_id, 'invoices.void'),
      'share', i.status = 'issued' and v_share,
      'download', private.has_permission(i.business_id, 'documents.download'),
      'record_payment', i.status = 'issued' and v_balance > 0 and private.has_permission(i.business_id, 'payments.record'),
      'reverse_allocation', private.has_permission(i.business_id, 'payments.reverse_allocation')));
end $$;

create or replace function public.list_open_invoices(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_bus    uuid := private.txt(p, 'business_id')::uuid;
  v_client uuid := private.txt(p, 'client_id')::uuid;
  v_today  date;
begin
  perform private.require_permission(v_bus, 'payments.allocate');
  v_today := private.today((select organization_id from public.businesses where id = v_bus));
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', x.id, 'number', x.invoice_number, 'currency', x.currency, 'issue_date', x.issue_date,
      'due_date', x.due_date, 'total', round(x.total, x.d)::text, 'paid', round(x.paid, x.d)::text,
      'balance', round(x.total - x.paid, x.d)::text, 'overdue', coalesce(x.due_date < v_today, false)
    ) order by x.due_date, x.issue_date, x.sequence_number), '[]'::jsonb)
    from (select i.*, cur.decimal_places as d, private.invoice_applied(i.id) as paid
          from public.invoices i join public.currencies cur on cur.code = i.currency
          where i.business_id = v_bus and i.client_id = v_client and i.status = 'issued') x
    where x.total - x.paid > 0);
end $$;

-- Sin las copias deshechas, y los cobros sin fecha al final.
create or replace function public.list_payments(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_org    uuid := private.txt(p, 'organization_id')::uuid;
  v_bus    uuid := private.txt(p, 'business_id')::uuid;
  v_client uuid := private.txt(p, 'client_id')::uuid;
  v_status text := coalesce(private.txt(p, 'status'), 'all');
  v_q      text := private.txt(p, 'q');
  v_from   date := private.date_input(p, 'from', 'La fecha inicial');
  v_to     date := private.date_input(p, 'to', 'La fecha final');
  v_size   int  := coalesce(private.txt(p, 'page_size')::int, 25);
  v_page   int  := greatest(coalesce(private.txt(p, 'page')::int, 1), 1);
  v_like   text;
  v_ids    uuid[];
  v_total  int;
  v_items  jsonb;
  v_summary jsonb;
begin
  perform private.require_session();
  if v_size not in (10, 25, 50) then v_size := 25; end if;
  if v_status not in ('all', 'confirmed', 'unallocated', 'void') then
    raise exception 'El filtro de estado no es válido';
  end if;
  if v_q is not null then
    v_like := '%' || replace(replace(replace(left(v_q, 100), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  v_ids := array(select id from public.businesses
                 where organization_id = v_org and id in (select private.business_ids('payments.read')));
  if v_bus is not null then v_ids := array(select x from unnest(v_ids) x where x = v_bus); end if;
  if cardinality(v_ids) = 0 then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'payments.read';
  end if;

  with base as (
    select pay.*, c.name as client_name, m.name as method_name, cur.decimal_places as d,
           private.payment_allocated(pay.id) as allocated
    from public.payments pay
    join public.clients c on c.id = pay.client_id
    join public.currencies cur on cur.code = pay.currency
    left join public.payment_methods m on m.id = pay.method_id
    where pay.business_id = any (v_ids) and pay.import_reverted_at is null
      and (v_client is null or pay.client_id = v_client)
      and (v_from is null or pay.payment_date >= v_from)
      and (v_to is null or pay.payment_date <= v_to)
      and (v_like is null or c.name ilike v_like or pay.reference ilike v_like
           or exists (select 1 from public.payment_allocations a join public.invoices i on i.id = a.invoice_id
                      where a.payment_id = pay.id and i.invoice_number ilike v_like))
  ), filtered as (
    select * from base f
    where case v_status
            when 'confirmed' then f.status = 'confirmed'
            when 'void' then f.status = 'void'
            when 'unallocated' then f.status = 'confirmed' and f.amount - f.allocated > 0
            else true
          end
  ), ordered as (
    select f.*, row_number() over (order by f.payment_date desc nulls last, f.created_at desc, f.id) as ord from filtered f
  )
  select
    (select count(*)::int from ordered),
    (select coalesce(jsonb_agg(jsonb_build_object(
        'id', o.id, 'business_id', o.business_id, 'client_id', o.client_id, 'client_name', o.client_name,
        'payment_date', o.payment_date, 'method_name', o.method_name, 'reference', o.reference,
        'currency', o.currency, 'amount', round(o.amount, o.d)::text,
        'allocated', round(o.allocated, o.d)::text,
        'unallocated', round(case when o.status = 'confirmed' then o.amount - o.allocated else 0 end, o.d)::text,
        'status', o.status,
        'invoices', (select coalesce(jsonb_agg(i.invoice_number order by i.sequence_number), '[]'::jsonb)
                     from public.payment_allocations a join public.invoices i on i.id = a.invoice_id
                     where a.payment_id = o.id and a.status = 'active')
      ) order by o.ord), '[]'::jsonb)
     from ordered o where o.ord > (v_page - 1) * v_size and o.ord <= v_page * v_size),
    -- Cobrado (por fecha de cobro) y sin asignar, cada moneda por separado.
    (select coalesce(jsonb_agg(jsonb_build_object(
        'currency', s.currency, 'received', s.received, 'unallocated', s.unallocated, 'count', s.n)
        order by s.currency), '[]'::jsonb)
     from (select b2.currency, count(*)::int as n, round(sum(b2.amount), max(b2.d))::text as received,
                  round(sum(b2.amount - b2.allocated), max(b2.d))::text as unallocated
           from base b2 where b2.status = 'confirmed' group by b2.currency) s)
  into v_total, v_items, v_summary;

  return jsonb_build_object('items', v_items, 'total', v_total, 'page', v_page, 'page_size', v_size,
                            'summary', v_summary);
end $$;

-- Sin las copias deshechas.
create or replace function public.list_expenses(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_org    uuid := private.txt(p, 'organization_id')::uuid;
  v_bus    uuid := private.txt(p, 'business_id')::uuid;
  v_status text := coalesce(private.txt(p, 'status'), 'all');
  v_cat    uuid := private.txt(p, 'category_id')::uuid;
  v_vendor uuid := private.txt(p, 'vendor_id')::uuid;
  v_type   text := private.txt(p, 'cost_type');
  v_q      text := private.txt(p, 'q');
  v_from   date := private.date_input(p, 'from', 'La fecha inicial');
  v_to     date := private.date_input(p, 'to', 'La fecha final');
  v_size   int  := coalesce(private.txt(p, 'page_size')::int, 25);
  v_page   int  := greatest(coalesce(private.txt(p, 'page')::int, 1), 1);
  v_like   text;
  v_ids    uuid[];
  v_total  int;
  v_items  jsonb;
  v_summary jsonb;
  v_cash   jsonb;
begin
  perform private.require_session();
  if v_size not in (10, 25, 50) then v_size := 25; end if;
  if v_status not in ('all', 'pending', 'partial', 'paid', 'unpaid', 'review', 'void') then
    raise exception 'El filtro de estado no es válido';
  end if;
  if v_type is not null and v_type not in ('direct', 'general') then raise exception 'El tipo de costo no es válido'; end if;
  if v_q is not null then
    v_like := '%' || replace(replace(replace(left(v_q, 100), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  v_ids := array(select id from public.businesses
                 where organization_id = v_org and id in (select private.business_ids('expenses.read')));
  if v_bus is not null then v_ids := array(select x from unnest(v_ids) x where x = v_bus); end if;
  if cardinality(v_ids) = 0 then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'expenses.read';
  end if;

  with base as (
    select e.*, c.name as category_name, v.name as vendor_name, cl.name as client_name, cur.decimal_places as d,
           private.expense_disbursed(e.id) as paid
    from public.expenses e
    join public.expense_categories c on c.id = e.category_id
    join public.currencies cur on cur.code = e.currency
    left join public.vendors v on v.id = e.vendor_id
    left join public.clients cl on cl.id = e.client_id
    where e.business_id = any (v_ids) and e.import_reverted_at is null
      and (v_cat is null or e.category_id = v_cat)
      and (v_vendor is null or e.vendor_id = v_vendor)
      and (v_type is null or e.cost_type = v_type)
      and (v_from is null or e.expense_date >= v_from)
      and (v_to is null or e.expense_date <= v_to)
      and (v_like is null or e.description ilike v_like or v.name ilike v_like or c.name ilike v_like)
  ), derived as (
    select base.*, case when base.status = 'void' then 'void' when base.status = 'pending_review' then 'review'
                        when base.paid = 0 then 'pending' when base.paid < base.amount then 'partial'
                        else 'paid' end as state
    from base
  ), filtered as (
    select * from derived f
    where case v_status
            when 'all' then true
            when 'unpaid' then f.state in ('pending', 'partial')
            else f.state = v_status
          end
  ), ordered as (
    select f.*, row_number() over (order by (f.state = 'review') desc, f.expense_date desc, f.created_at desc, f.id) as ord
    from filtered f
  )
  select
    (select count(*)::int from ordered),
    (select coalesce(jsonb_agg(jsonb_build_object(
        'id', o.id, 'business_id', o.business_id, 'description', o.description,
        'category_id', o.category_id, 'category_name', o.category_name, 'cost_type', o.cost_type,
        'vendor_id', o.vendor_id, 'vendor_name', o.vendor_name, 'client_name', o.client_name,
        'expense_date', o.expense_date, 'due_date', o.due_date, 'currency', o.currency,
        'amount', round(o.amount, o.d)::text, 'paid', round(o.paid, o.d)::text,
        'pending', round(case when o.status = 'active' then o.amount - o.paid else 0 end, o.d)::text,
        'state', o.state, 'recurring', o.recurrence_id is not null, 'fee', o.related_payment_id is not null
      ) order by o.ord), '[]'::jsonb)
     from ordered o where o.ord > (v_page - 1) * v_size and o.ord <= v_page * v_size),
    -- Devengado: gastos confirmados del filtro, cada moneda por separado.
    (select coalesce(jsonb_agg(jsonb_build_object(
        'currency', s.currency, 'accrued', s.accrued, 'paid', s.paid, 'pending', s.pending, 'count', s.n)
        order by s.currency), '[]'::jsonb)
     from (select d2.currency, count(*)::int as n, round(sum(d2.amount), max(d2.d))::text as accrued,
                  round(sum(d2.paid), max(d2.d))::text as paid,
                  round(sum(d2.amount - d2.paid), max(d2.d))::text as pending
           from derived d2 where d2.status = 'active' group by d2.currency) s)
  into v_total, v_items, v_summary;

  -- Caja: desembolsos confirmados con payment_date en el período (sean del gasto que sean).
  select coalesce(jsonb_agg(jsonb_build_object('currency', s.currency, 'paid', s.paid, 'count', s.n)
                            order by s.currency), '[]'::jsonb)
  into v_cash
  from (select x.currency, count(*)::int as n, round(sum(x.amount), max(cur.decimal_places))::text as paid
        from public.expense_disbursements x join public.currencies cur on cur.code = x.currency
        join public.expenses e on e.id = x.expense_id
        where x.business_id = any (v_ids) and x.status = 'confirmed'
          and (v_from is null or x.payment_date >= v_from)
          and (v_to is null or x.payment_date <= v_to)
          and (v_cat is null or e.category_id = v_cat)
          and (v_vendor is null or e.vendor_id = v_vendor)
          and (v_type is null or e.cost_type = v_type)
        group by x.currency) s;

  return jsonb_build_object('items', v_items, 'total', v_total, 'page', v_page, 'page_size', v_size,
                            'summary', v_summary, 'cash', v_cash,
                            'recurring_due', (select count(*)::int from public.recurring_expenses r
                                              where r.business_id = any (v_ids) and r.status = 'active'
                                                and r.next_run_date <= private.today(v_org)
                                                and (r.end_date is null or r.next_run_date <= r.end_date)));
end $$;

-- El cliente no ve las copias deshechas.
create or replace function private.portal_invoices()
returns table (id uuid, client_id uuid, business_id uuid, currency text, dp int, status text, number text, issue_date date, due_date date,
               seq bigint, total numeric, paid numeric, balance numeric, overdue boolean)
language sql stable security definer set search_path = ''
as $$
  select i.id, i.client_id, i.business_id, i.currency::text, cur.decimal_places::int, i.status, i.invoice_number, i.issue_date, i.due_date,
         i.sequence_number::bigint, i.total, a.paid, case when i.status = 'issued' then i.total - a.paid else 0 end,
         coalesce(i.status = 'issued' and i.total - a.paid > 0 and i.due_date < private.today(i.organization_id), false)
  from public.invoices i join public.currencies cur on cur.code = i.currency
  cross join lateral (select private.invoice_applied(i.id) as paid) a
  where i.client_id in (select private.portal_client_ids()) and i.status in ('issued', 'void') and i.import_reverted_at is null
$$;

create or replace function public.portal_list_payments(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_page int := greatest(coalesce(private.txt(p, 'page')::int, 1), 1); v_client uuid := private.txt(p, 'client_id')::uuid;
begin
  perform private.require_portal();
  return (
    with rows as materialized (
      select i.id, i.number, i.currency, i.dp, b.name as business_name, pay.payment_date, a.amount_applied,
             row_number() over (order by pay.payment_date desc nulls last, a.created_at desc, a.id) as ord
      from private.portal_invoices() i
      join public.payment_allocations a on a.invoice_id = i.id and a.status = 'active'
      join public.payments pay on pay.id = a.payment_id and pay.status = 'confirmed'
      join public.businesses b on b.id = i.business_id
      where v_client is null or i.client_id = v_client)
    select jsonb_build_object('total', count(*)::int, 'page', v_page, 'page_size', 25,
      'items', coalesce(jsonb_agg(jsonb_build_object('invoice_id', r.id, 'invoice_number', r.number, 'business', r.business_name, 'date', r.payment_date,
                 'amount', round(r.amount_applied, r.dp)::text, 'currency', r.currency) order by r.ord)
                 filter (where r.ord > (v_page - 1) * 25 and r.ord <= v_page * 25), '[]'::jsonb))
    from rows r);
end $$;

-- Un cobro sin fecha es histórico: salda su factura a cualquier fecha consultada (D-068).
create or replace function private.open_items(p_ids uuid[], p_date date, p_target text)
returns table (kind text, source_id uuid, business_id uuid, client_id uuid, category_id uuid, ref text, doc_date date,
               due_date date, currency text, total numeric, balance numeric, converted numeric, days int, bucket text)
language sql stable security definer set search_path = ''
as $$
  with docs as (
    select 'receivable'::text as k, i.id, i.organization_id as org, i.business_id as biz, i.client_id as cli, null::uuid as cat,
           i.invoice_number as ref, i.issue_date as d, i.due_date as due, i.currency::text as cur, i.total as tot,
           i.total - coalesce((select sum(a.amount_applied) from public.payment_allocations a
                               join public.payments p on p.id = a.payment_id
                               where a.invoice_id = i.id and a.status = 'active' and p.status = 'confirmed'
                                 and (p.payment_date is null or p.payment_date <= p_date)), 0) as bal
    from public.invoices i
    where i.business_id = any (p_ids) and i.status = 'issued' and i.issue_date <= p_date
    union all
    select 'payable', e.id, e.organization_id, e.business_id, e.client_id, e.category_id, e.description, e.expense_date, e.due_date,
           e.currency::text, e.amount,
           e.amount - coalesce((select sum(x.amount_applied) from public.expense_disbursements x
                                where x.expense_id = e.id and x.status = 'confirmed' and x.payment_date <= p_date), 0)
    from public.expenses e
    where e.business_id = any (p_ids) and e.status = 'active' and e.expense_date <= p_date
  ), open as (select * from docs where bal > 0
  ), pairs as materialized (
    select q.org, q.cur, q.d, r.num, r.den
    from (select distinct org, cur, d from open) q left join lateral private.rate_on(q.org, q.cur, p_target, q.d) r on true
  )
  select o.k, o.id, o.biz, o.cli, o.cat, o.ref, o.d, o.due, o.cur, o.tot, o.bal,
         round(o.bal * pairs.num / pairs.den, t.decimal_places), p_date - coalesce(o.due, o.d),
         case when o.due >= p_date then 'current'
              when p_date - coalesce(o.due, o.d) <= 30 then '0-30' when p_date - coalesce(o.due, o.d) <= 60 then '31-60'
              when p_date - coalesce(o.due, o.d) <= 90 then '61-90' else '90+' end
  from open o
  join pairs on pairs.org = o.org and pairs.cur = o.cur and pairs.d = o.d
  join public.currencies t on t.code = p_target
$$;

-- Informa de los cobros sin fecha (fuera de caja) y no los usa para los días de cobro.
create or replace function public.get_analytics(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_ids   uuid[] := private.report_scope(p);
  v_org   uuid := private.txt(p, 'organization_id')::uuid;
  v_cur   text := private.report_currency(p);
  v_basis text := coalesce(private.txt(p, 'basis'), 'service');
  v_from  date := private.date_input(p, 'from', 'La fecha inicial');
  v_to    date := private.date_input(p, 'to', 'La fecha final');
  v_cfrom date := private.date_input(p, 'compare_from', 'La fecha inicial de la comparación');
  v_cto   date := private.date_input(p, 'compare_to', 'La fecha final de la comparación');
  v_client uuid := private.txt(p, 'client_id')::uuid;
  v_sec   text[] := array(select jsonb_array_elements_text(coalesce(p->'sections', '[]'::jsonb)));
  v_today date := private.today(v_org);
  v_at    date;
  v_in    text;
  v_out   text;
  v_first date;
  v_last  date;
  d       int;
  r       jsonb;
begin
  if v_basis not in ('service', 'issue', 'cash') then raise exception 'La base del reporte no es válida'; end if;
  if v_from > v_to then raise exception 'La fecha inicial no puede ser posterior a la final'; end if;
  select decimal_places into d from public.currencies where code = v_cur;
  v_in := case v_basis when 'cash' then 'cash_in' else v_basis end;
  v_out := case v_basis when 'cash' then 'cash_out' else 'accrued' end;
  v_at := least(v_today, coalesce(v_to, v_today));  -- los saldos nunca son de una fecha futura
  r := jsonb_build_object('currency', v_cur, 'decimals', d, 'from', v_from, 'to', v_to, 'basis', v_basis, 'at', v_at,
    'undated', (select coalesce(jsonb_agg(jsonb_build_object('currency', s.currency, 'count', s.n, 'amount', round(s.a, s.dp)::text) order by s.currency), '[]'::jsonb)
                from (select y.currency, count(*)::int as n, sum(y.amount) as a, max(c.decimal_places) as dp
                      from public.payments y join public.currencies c on c.code = y.currency
                      where y.business_id = any (v_ids) and y.status = 'confirmed' and y.payment_date is null and (v_client is null or y.client_id = v_client)
                      group by y.currency) s));

  if 'metrics' = any (v_sec) then
    r := r || jsonb_build_object('metrics', private.period_metrics(v_ids, v_from, v_to, v_cur, v_client));
    if v_cfrom is not null and v_cto is not null then
      r := r || jsonb_build_object('compare', private.period_metrics(v_ids, v_cfrom, v_cto, v_cur, v_client));
    end if;
  end if;

  -- Evolución mensual: siempre meses completos, al menos 12, y como máximo 36. Termina en el mes en curso o en el
  -- último con operaciones si es posterior: los meses que no han llegado no se dibujan como ceros.
  if 'series' = any (v_sec) then
    select greatest(date_trunc('month', least(v_today, coalesce(v_to, v_today))::timestamp), date_trunc('month', max(o.op_date)::timestamp))::date
      into v_last from private.money_ops(v_ids, array[v_in, v_out], v_from, v_to, v_cur) o
      where v_client is null or o.client_id = v_client;
    v_first := coalesce(v_from, (select min(o.op_date) from private.money_ops(v_ids, array[v_in, v_out], null, null, v_cur) o
                                 where v_client is null or o.client_id = v_client), v_last);
    v_first := greatest(least(date_trunc('month', v_first), v_last - interval '11 months'), v_last - interval '35 months')::date;
    r := r || jsonb_build_object('series', (
      select jsonb_agg(jsonb_build_object('month', to_char(m.m, 'YYYY-MM'), 'income', round(coalesce(s.i, 0), d)::text,
                                          'expense', round(coalesce(s.e, 0), d)::text,
                                          'net', round(coalesce(s.i, 0) - coalesce(s.e, 0), d)::text,
                                          'count', coalesce(s.n, 0), 'missing', coalesce(s.x, 0)) order by m.m)
      from generate_series(v_first::timestamp, v_last::timestamp, interval '1 month') m(m)
      left join (select date_trunc('month', o.op_date::timestamp) as mm, sum(o.converted) filter (where o.kind = v_in) as i,
                        sum(o.converted) filter (where o.kind = v_out) as e, count(*)::int as n,
                        (count(*) filter (where o.converted is null))::int as x
                 from private.money_ops(v_ids, array[v_in, v_out], v_first, (v_last + interval '1 month - 1 day')::date, v_cur) o
                 where v_client is null or o.client_id = v_client
                 group by 1) s on s.mm = m.m));
  end if;

  if 'categories' = any (v_sec) then
    r := r || jsonb_build_object('categories', (
      select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'cost_type', s.cost_type, 'amount', round(s.a, d)::text,
                                                   'share', private.pct(s.a, s.whole), 'count', s.n) order by s.a desc, s.name), '[]'::jsonb)
      -- Cada negocio tiene sus categorías: en consolidado se agrupan por nombre y tipo de costo.
      from (select (array_agg(c.id))[1] as id, c.name, e.cost_type, coalesce(sum(o.converted), 0) as a, count(*)::int as n,
                   sum(sum(o.converted)) over () as whole
            from private.money_ops(v_ids, array[v_out], v_from, v_to, v_cur) o
            join public.expenses e on e.id = o.source_id join public.expense_categories c on c.id = o.category_id
            where v_client is null or o.client_id = v_client
            group by c.name, e.cost_type) s));
  end if;

  if 'businesses' = any (v_sec) then
    r := r || jsonb_build_object('businesses', (
      select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'accent', b.accent,
          'income', round(coalesce(s.i, 0), d)::text, 'expense', round(coalesce(s.e, 0), d)::text,
          'result', round(coalesce(s.i, 0) - coalesce(s.e, 0), d)::text,
          'margin', private.pct(coalesce(s.i, 0) - coalesce(s.e, 0), s.i)) order by coalesce(s.i, 0) desc, b.name), '[]'::jsonb)
      from public.businesses b
      left join (select o.business_id, sum(o.converted) filter (where o.kind = v_in) as i, sum(o.converted) filter (where o.kind = v_out) as e
                 from private.money_ops(v_ids, array[v_in, v_out], v_from, v_to, v_cur) o
                 where v_client is null or o.client_id = v_client group by o.business_id) s on s.business_id = b.id
      where b.id = any (v_ids)));
  end if;

  -- Rentabilidad estimada = ingresos del cliente − gastos con ese cliente asignado. Los gastos generales no se reparten.
  if 'clients' = any (v_sec) then
    r := r || jsonb_build_object('clients', (
      select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'client_type', c.client_type,
          'income', round(s.i, d)::text, 'share', private.pct(s.i, s.whole), 'direct_expense', round(s.e, d)::text,
          'result', round(s.i - s.e, d)::text, 'count', s.n, 'balance', round(coalesce(b.bal, 0), d)::text)
          order by s.i desc, c.name), '[]'::jsonb)
      from (select o.client_id, coalesce(sum(o.converted) filter (where o.kind = v_in), 0) as i,
                   coalesce(sum(o.converted) filter (where o.kind = v_out), 0) as e,
                   count(distinct o.source_id) filter (where o.kind = v_in) as n,
                   sum(coalesce(sum(o.converted) filter (where o.kind = v_in), 0)) over () as whole
            from private.money_ops(v_ids, array[v_in, v_out], v_from, v_to, v_cur) o
            where o.client_id is not null and (v_client is null or o.client_id = v_client)
            group by o.client_id) s
      join public.clients c on c.id = s.client_id
      left join (select x.client_id, sum(x.converted) as bal from private.open_items(v_ids, v_at, v_cur) x
                 where x.kind = 'receivable' group by x.client_id) b on b.client_id = s.client_id));
  end if;

  -- Un cobro no se reparte entre servicios: con base caja no se calcula.
  if 'services' = any (v_sec) and v_basis <> 'cash' then
    r := r || jsonb_build_object('services', (
      select coalesce(jsonb_agg(jsonb_build_object('name', s.name, 'unit', s.unit, 'quantity', trim_scale(s.q)::text,
          'amount', round(s.a, d)::text, 'share', private.pct(s.a, s.whole), 'lines', s.n) order by s.a desc, s.name), '[]'::jsonb)
      from (select coalesce(l.service_name, 'Sin servicio del catálogo') as name, l.unit, sum(l.quantity) as q,
                   coalesce(sum(l.converted), 0) as a, count(*)::int as n, sum(sum(l.converted)) over () as whole
            from private.line_ops(v_ids, v_basis, v_from, v_to, v_cur) l
            where v_client is null or l.client_id = v_client
            group by 1, l.unit) s));
  end if;

  if 'open' = any (v_sec) then
    r := r || jsonb_build_object('open', (
      select jsonb_object_agg(k.kind, jsonb_build_object(
        'amount', round(coalesce(s.a, 0), d)::text, 'count', coalesce(s.n, 0), 'missing', coalesce(s.x, 0),
        'overdue', round(coalesce(s.oa, 0), d)::text, 'overdue_count', coalesce(s.o, 0),
        'buckets', (select jsonb_agg(jsonb_build_object('bucket', b.b, 'amount', round(coalesce(sb.a, 0), d)::text, 'count', coalesce(sb.n, 0)) order by b.ord)
                    from unnest(array['current', '0-30', '31-60', '61-90', '90+']) with ordinality b(b, ord)
                    left join (select z.bucket, sum(z.converted) as a, count(*)::int as n from private.open_items(v_ids, v_at, v_cur) z
                               where z.kind = k.kind and (v_client is null or z.client_id = v_client) group by z.bucket) sb on sb.bucket = b.b)))
      from (values ('receivable'), ('payable')) k(kind)
      left join (select z.kind, sum(z.converted) as a, count(*)::int as n, (count(*) filter (where z.converted is null))::int as x,
                        sum(z.converted) filter (where z.due_date < v_at) as oa, (count(*) filter (where z.due_date < v_at))::int as o
                 from private.open_items(v_ids, v_at, v_cur) z
                 where v_client is null or z.client_id = v_client group by z.kind) s on s.kind = k.kind));
  end if;

  -- Días promedio de cobro: facturas que quedaron saldadas en el período, por el cobro que las saldó.
  if 'collection' = any (v_sec) then
    r := r || jsonb_build_object('collection', (
      select jsonb_build_object('count', count(*)::int, 'days', round(avg(s.days), 1)::text,
                                'weighted_days', round(sum(s.days * s.conv) / nullif(sum(s.conv) filter (where s.conv is not null), 0), 1)::text)
      from (select i.id, max(pay.payment_date) - i.issue_date as days, max(o.converted) as conv
            from public.invoices i
            join public.payment_allocations a on a.invoice_id = i.id and a.status = 'active'
            join public.payments pay on pay.id = a.payment_id
            join private.money_ops(v_ids, array['issue'], null, null, v_cur) o on o.source_id = i.id
            where i.business_id = any (v_ids) and i.status = 'issued' and (v_client is null or i.client_id = v_client)
            group by i.id
            having sum(a.amount_applied) = i.total and bool_and(pay.payment_date is not null)
               and (v_from is null or max(pay.payment_date) >= v_from) and (v_to is null or max(pay.payment_date) <= v_to)) s));
  end if;

  if 'recent' = any (v_sec) then
    r := r || jsonb_build_object('recent', (
      select coalesce(jsonb_agg(jsonb_build_object('kind', s.kind, 'source_id', s.source_id, 'date', s.op_date, 'ref', s.ref,
          'business_id', s.business_id, 'client_name', c.name, 'category_name', g.name, 'currency', s.currency,
          'amount', round(s.amount, cur.decimal_places)::text, 'converted', round(s.converted, d)::text) order by s.op_date desc, s.kind, s.source_id), '[]'::jsonb)
      from (select o.* from private.money_ops(v_ids, array['cash_in', 'cash_out'], null, v_today, v_cur) o
            order by o.op_date desc, o.kind, o.source_id limit 8) s
      join public.currencies cur on cur.code = s.currency
      left join public.clients c on c.id = s.client_id left join public.expense_categories g on g.id = s.category_id));
  end if;
  return r;
end $$;

create or replace function public.get_fx_report(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_ids uuid[] := private.report_scope(p);
  v_org uuid := private.txt(p, 'organization_id')::uuid;
  v_cur text := private.report_currency(p);
  v_from date := private.date_input(p, 'from', 'La fecha inicial');
  v_to date := private.date_input(p, 'to', 'La fecha final');
  v_dt int; v_ops jsonb; v_diff jsonb;
begin
  if v_from > v_to then raise exception 'La fecha inicial no puede ser posterior a la final'; end if;
  select decimal_places into v_dt from public.currencies where code = v_cur;

  with ops as materialized (
    select o.*, c.decimal_places as d
    from private.money_ops(v_ids, array['service', 'issue', 'cash_in', 'accrued', 'cash_out'], v_from, v_to, v_cur) o
    join public.currencies c on c.code = o.currency
  )
  select jsonb_build_object(
    'totals', (select coalesce(jsonb_agg(to_jsonb(s) order by s.kind, s.currency), '[]'::jsonb) from (
        select o.kind, o.currency, count(*)::int as count, round(sum(o.amount), max(o.d))::text as amount,
               round(coalesce(sum(o.converted), 0), v_dt)::text as converted,
               (count(*) filter (where o.converted is null))::int as missing_count,
               round(coalesce(sum(o.amount) filter (where o.converted is null), 0), max(o.d))::text as missing_amount
        from ops o group by o.kind, o.currency) s),
    'consolidated', (select coalesce(jsonb_object_agg(s.kind, jsonb_build_object('converted', s.converted, 'missing', s.missing)), '{}'::jsonb) from (
        select o.kind, round(coalesce(sum(o.converted), 0), v_dt)::text as converted,
               (count(*) filter (where o.converted is null))::int as missing
        from ops o group by o.kind) s),
    -- Sin servicio: es la misma factura que en emisión y saldría dos veces.
    'missing', (select coalesce(jsonb_agg(to_jsonb(s) order by s.date desc, s.source_id), '[]'::jsonb) from (
        select o.kind, o.source_id, o.ref, o.fx_date as date, o.currency, round(o.amount, o.d)::text as amount
        from ops o where o.converted is null and o.kind <> 'service' order by o.fx_date desc limit 100) s),
    'rates', (select coalesce(jsonb_agg(to_jsonb(s) order by s.currency, s.rate_date desc), '[]'::jsonb) from (
        select o.currency, o.fx_kind as kind, trim_scale(round(o.rate, 10))::text as rate, o.rate_date,
               count(*)::int as operations, max(o.fx_date) as last_used, max(o.fx_date - o.rate_date)::int as max_age_days
        from ops o where o.fx_kind <> 'same' and o.kind <> 'service'
        group by o.currency, o.fx_kind, o.rate, o.rate_date) s)
  ) into v_ops;

  -- Diferencia realizada: lo que valió al pagarse frente a lo que valía al documentarse, cada uno con la tasa de su
  -- fecha. Positiva = a favor. Se informa aparte: no se suma a ingresos ni a gastos.
  with links as (
    select 'payment'::text as kind, p2.id as source_id, i.invoice_number as ref, i.id as doc_id, i.issue_date as doc_date,
           i.currency::text as doc_cur, a.amount_applied as doc_amt, p2.payment_date as pay_date, p2.currency::text as pay_cur,
           a.amount_from_payment as pay_amt, 1 as sign
    from public.payment_allocations a
    join public.payments p2 on p2.id = a.payment_id join public.invoices i on i.id = a.invoice_id
    where a.business_id = any (v_ids) and a.status = 'active' and p2.status = 'confirmed' and p2.payment_date is not null
    union all
    select 'expense', e.id, e.description, e.id, e.expense_date, e.currency::text, x.amount_applied, x.payment_date,
           x.currency::text, x.amount, -1
    from public.expense_disbursements x join public.expenses e on e.id = x.expense_id
    where x.business_id = any (v_ids) and x.status = 'confirmed'
  ), valued as (
    select l.*, round(l.doc_amt * a.num / a.den, v_dt) as booked, round(l.pay_amt * b.num / b.den, v_dt) as settled,
           cd.decimal_places as dd, cp.decimal_places as pd
    from links l
    join public.currencies cd on cd.code = l.doc_cur join public.currencies cp on cp.code = l.pay_cur
    left join lateral private.rate_on(v_org, l.doc_cur, v_cur, l.doc_date) a on true
    left join lateral private.rate_on(v_org, l.pay_cur, v_cur, l.pay_date) b on true
    where (l.doc_cur <> v_cur or l.pay_cur <> v_cur)
      and (v_from is null or l.pay_date >= v_from) and (v_to is null or l.pay_date <= v_to)
  ), diff as (
    select v.*, (v.settled - v.booked) * v.sign as difference from valued v
  )
  select jsonb_build_object(
    'total', round(coalesce(sum(d.difference), 0), v_dt)::text,
    'count', count(*)::int, 'missing', (count(*) filter (where d.difference is null))::int,
    'items', (select coalesce(jsonb_agg(jsonb_build_object(
        'kind', s.kind, 'source_id', s.source_id, 'ref', s.ref, 'doc_date', s.doc_date, 'pay_date', s.pay_date,
        'doc_currency', s.doc_cur, 'doc_amount', round(s.doc_amt, s.dd)::text,
        'pay_currency', s.pay_cur, 'pay_amount', round(s.pay_amt, s.pd)::text,
        'booked', round(s.booked, v_dt)::text, 'settled', round(s.settled, v_dt)::text,
        'difference', round(s.difference, v_dt)::text) order by s.pay_date desc, s.ref), '[]'::jsonb)
      from (select * from diff order by pay_date desc, ref limit 100) s))
  into v_diff from diff d;

  return v_ops || jsonb_build_object('currency', v_cur, 'decimals', v_dt, 'from', v_from, 'to', v_to, 'differences', v_diff);
end $$;

-- Sin vencimiento no hay mora.
create or replace function public.get_invoice_balance(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare i public.invoices; d int; v_paid numeric; v_balance numeric;
begin
  perform private.require_session();
  select * into i from public.invoices where id = p_id;
  if i.id is null or not (private.has_permission(i.business_id, 'invoices.read_amounts')
                          or private.has_permission(i.business_id, 'payments.read')) then
    raise exception 'Esa factura no existe o no tienes acceso' using errcode = '42501';
  end if;
  select decimal_places into d from public.currencies where code = i.currency;
  v_paid := private.invoice_applied(i.id);
  v_balance := case when i.status = 'issued' then i.total - v_paid else 0 end;
  return jsonb_build_object(
    'id', i.id, 'number', i.invoice_number, 'status', i.status, 'currency', i.currency,
    'total', round(i.total, d)::text, 'paid', round(v_paid, d)::text, 'balance', round(v_balance, d)::text,
    'overdue', coalesce(i.status = 'issued' and v_balance > 0 and i.due_date < private.today(i.organization_id), false),
    'last_payment_date', (select max(pay.payment_date) from public.payment_allocations a
                          join public.payments pay on pay.id = a.payment_id
                          where a.invoice_id = i.id and a.status = 'active'));
end $$;

create or replace function public.public_invoice_by_token(p_token text, p_ip text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare l public.public_invoice_links; i public.invoices; d int; v_paid numeric;
begin
  perform private.hit_rate_limit('public_link:' || coalesce(left(p_ip, 64), '?'), 60, interval '5 minutes');
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{43}$' then return null; end if;

  select * into l from public.public_invoice_links
   where token_hash = sha256(convert_to(p_token, 'UTF8')) and revoked_at is null and expires_at > now();
  if l.id is null then return null; end if;
  select * into i from public.invoices where id = l.invoice_id and status = 'issued';
  if i.id is null then return null; end if;

  update public.public_invoice_links set access_count = access_count + 1, last_accessed_at = now() where id = l.id;
  select decimal_places into d from public.currencies where code = i.currency;
  v_paid := private.invoice_applied(i.id);

  return jsonb_build_object(
    'organization_id', i.organization_id, 'business_id', i.business_id, 'invoice_id', i.id,
    'snapshot_id', i.current_snapshot_id,
    'document', (select payload from public.invoice_snapshots where id = i.current_snapshot_id),
    'paid', round(v_paid, d)::text, 'balance', round(i.total - v_paid, d)::text,
    'overdue', coalesce(i.total - v_paid > 0 and i.due_date < private.today(i.organization_id), false),
    'expires_at', l.expires_at);
end $$;

-- Un cobro sin fecha no es caja de ningún período, tampoco sin rango de fechas.
create or replace function private.money_ops(p_ids uuid[], p_kinds text[], p_from date, p_to date, p_target text)
returns table (kind text, op_date date, business_id uuid, client_id uuid, category_id uuid, source_id uuid, ref text,
               currency text, amount numeric, converted numeric, fx_date date, fx_kind text, rate numeric,
               rate_date date, rate_ids uuid[], no_period boolean)
language sql stable security definer set search_path = ''
as $$
  with docs as (
    select 'issue'::text as k, i.issue_date as d, i.organization_id as org, i.business_id as biz, i.client_id as cli,
           null::uuid as cat, i.id as src, i.invoice_number as ref, i.currency::text as cur, i.total as amt
    from public.invoices i
    where i.business_id = any (p_ids) and i.status = 'issued' and p_kinds && array['issue', 'service']
    union all
    select 'cash_in', p.payment_date, p.organization_id, p.business_id, p.client_id, null, p.id, p.reference, p.currency::text, p.amount
    from public.payments p
    where p.business_id = any (p_ids) and p.status = 'confirmed' and 'cash_in' = any (p_kinds)
      and p.payment_date is not null and (p_from is null or p.payment_date >= p_from) and (p_to is null or p.payment_date <= p_to)
    union all
    select 'accrued', e.expense_date, e.organization_id, e.business_id, e.client_id, e.category_id, e.id, e.description,
           e.currency::text, e.amount
    from public.expenses e
    where e.business_id = any (p_ids) and e.status = 'active' and 'accrued' = any (p_kinds)
      and (p_from is null or e.expense_date >= p_from) and (p_to is null or e.expense_date <= p_to)
    union all
    select 'cash_out', x.payment_date, x.organization_id, x.business_id, e.client_id, e.category_id, e.id, e.description,
           x.currency::text, x.amount
    from public.expense_disbursements x join public.expenses e on e.id = x.expense_id
    where x.business_id = any (p_ids) and x.status = 'confirmed' and 'cash_out' = any (p_kinds)
      and (p_from is null or x.payment_date >= p_from) and (p_to is null or x.payment_date <= p_to)
  ), pairs as materialized (
    select q.org, q.cur, q.d, r.num, r.den, r.kind as fxk, r.rate_date, r.rate_ids
    from (select distinct org, cur, d from docs) q
    left join lateral private.rate_on(q.org, q.cur, p_target, q.d) r on true
  ), valued as (
    select docs.*, round(docs.amt * pairs.num / pairs.den, t.decimal_places) as conv, pairs.fxk,
           pairs.num / pairs.den as rate, pairs.rate_date, pairs.rate_ids, c.decimal_places as dp, t.decimal_places as dt
    from docs
    join pairs on pairs.org = docs.org and pairs.cur = docs.cur and pairs.d = docs.d
    join public.currencies c on c.code = docs.cur
    join public.currencies t on t.code = p_target
  ), lines as (
    select v.*, coalesce(it.service_period_end, i.service_period_end, i.issue_date) as sd,
           coalesce(it.service_period_end, i.service_period_end) is null as np,
           sum(it.line_total) over (partition by v.src order by it.sort_order) as hi,
           sum(it.line_total) over (partition by v.src order by it.sort_order) - it.line_total as lo,
           nullif(sum(it.line_total) over (partition by v.src), 0) as whole
    from valued v
    join public.invoices i on i.id = v.src
    join public.invoice_items it on it.invoice_id = i.id
    where v.k = 'issue' and 'service' = any (p_kinds)
  )
  select v.k, v.d, v.biz, v.cli, v.cat, v.src, v.ref, v.cur, v.amt, v.conv, v.d, v.fxk, v.rate, v.rate_date, v.rate_ids, false
  from valued v
  where v.k = any (p_kinds) and (p_from is null or v.d >= p_from) and (p_to is null or v.d <= p_to)
  union all
  select 'service', l.sd, l.biz, l.cli, null, l.src, l.ref, l.cur,
         sum(coalesce(round(l.amt * l.hi / l.whole, l.dp) - round(l.amt * l.lo / l.whole, l.dp), 0)),
         case when l.fxk is not null
              then sum(coalesce(round(l.conv * l.hi / l.whole, l.dt) - round(l.conv * l.lo / l.whole, l.dt), 0)) end,
         l.d, l.fxk, l.rate, l.rate_date, l.rate_ids, bool_or(l.np)
  from lines l
  where (p_from is null or l.sd >= p_from) and (p_to is null or l.sd <= p_to)
  group by l.src, l.sd, l.biz, l.cli, l.ref, l.cur, l.d, l.fxk, l.rate, l.rate_date, l.rate_ids
$$;

-- ───────────────────────── ayudantes

create function private.import_num(p text) returns numeric
language sql immutable set search_path = ''
as $$ select case when p ~ '^\d{1,12}(\.\d{1,10})?$' then p::numeric end $$;

create function private.import_log(b public.import_batches, p_kind text, r jsonb, p_ext text, p_outcome text, p_message text, p_entity uuid)
returns void language sql security definer set search_path = ''
as $$
  insert into public.import_rows (organization_id, business_id, batch_id, source, kind, row_number, external_id, original, data, outcome, message, entity_id)
  values (b.organization_id, b.business_id, b.id, b.source, p_kind, coalesce((r->>'n')::int, 0), p_ext, coalesce(r->'raw', '{}'::jsonb),
          r - 'raw' - 'n', p_outcome, left(p_message, 500), p_entity)
$$;

-- Lo que ya se importó de este origen (y no se ha deshecho).
create function private.import_find(b public.import_batches, p_kind text, p_ref text) returns uuid
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select x.entity_id from public.import_rows x
     where x.business_id = b.business_id and x.source = b.source and x.kind = p_kind and x.outcome = 'imported'
       and x.external_id is not null and lower(x.external_id) = lower(btrim(p_ref))),
    case when p_kind = 'invoice' then
      (select x.entity_id from public.import_rows x
       where x.business_id = b.business_id and x.source = b.source and x.kind = 'invoice' and x.outcome = 'imported'
         and lower(x.data->>'number') = lower(btrim(p_ref)) limit 1) end)
$$;

create function private.import_business_client(b public.import_batches, p_name text) returns uuid
language sql stable security definer set search_path = ''
as $$
  select c.id from public.clients c join public.business_clients bc on bc.client_id = c.id and bc.business_id = b.business_id
  where c.organization_id = b.organization_id and lower(btrim(c.name)) = lower(btrim(p_name))
$$;

-- ───────────────────────── una fila de cada tipo (si algo no cuadra, falla la fila entera)

create function private.import_client(b public.import_batches, r jsonb, out entity uuid, out outcome text, out message text)
language plpgsql security definer set search_path = ''
as $$
declare v_name text := private.txt(r, 'name'); v_type text := coalesce(private.txt(r, 'client_type'), 'company'); v_status text;
begin
  if v_name is null then raise exception 'Falta el nombre del cliente'; end if;
  if v_type not in ('person', 'company', 'agency') then raise exception 'El tipo de cliente no es válido'; end if;
  if length(v_name) > 200 then raise exception 'El nombre admite hasta 200 caracteres'; end if;
  select id, status into entity, v_status from public.clients
  where organization_id = b.organization_id and lower(btrim(name)) = lower(v_name);
  if entity is not null then
    -- Archivado al deshacer una importación anterior: vuelve con esta.
    if v_status = 'archived' and exists (select 1 from public.import_rows x where x.entity_id = entity and x.kind = 'client' and x.outcome = 'reverted') then
      update public.clients set status = 'active' where id = entity;
      insert into public.business_clients (organization_id, business_id, client_id) values (b.organization_id, b.business_id, entity)
      on conflict do nothing;
      outcome := 'imported'; message := 'Se recuperó la ficha de una importación deshecha';
      return;
    end if;
    outcome := 'skipped';
    insert into public.business_clients (organization_id, business_id, client_id) values (b.organization_id, b.business_id, entity)
    on conflict do nothing;
    message := case when found then 'Ya existía en otro negocio: se usa la misma ficha, sin cambiarla, y se añade a este'
                    else 'Ya existe: se usa esa ficha, sin cambiarla' end;
    return;
  end if;
  insert into public.clients (organization_id, name, client_type, email, phone, country, address, tax_id, notes, status, legacy_ref, created_by)
  values (b.organization_id, v_name, v_type, private.txt(r, 'email'), private.txt(r, 'phone'), upper(private.txt(r, 'country')),
          private.txt(r, 'address'), private.txt(r, 'tax_id'), private.txt(r, 'notes'),
          case when private.txt(r, 'status') = 'archived' then 'archived' else 'active' end,
          b.source || ':' || coalesce(private.txt(r, 'external_id'), v_name), auth.uid())
  returning id into entity;
  insert into public.business_clients (organization_id, business_id, client_id) values (b.organization_id, b.business_id, entity);
  outcome := 'imported';
end $$;

-- Una factura con sus líneas. Entra emitida con su número original, o como borrador (que aquí no lleva número).
create function private.import_invoice(b public.import_batches, r jsonb, p_lines jsonb, out entity uuid, out outcome text, out message text)
language plpgsql security definer set search_path = ''
as $$
declare
  i public.invoices; bus public.businesses; c public.clients; d int; l jsonb; n bigint; v_total numeric; v_lines jsonb := p_lines;
  v_qty numeric; v_price numeric; v_disc numeric; v_line numeric; v_ldisc numeric := 0; v_end uuid; v_url text; v_desc text;
  v_from date; v_to date; v_number text := upper(private.txt(r, 'number')); v_status text := private.txt(r, 'status');
  v_doc jsonb; v_snap uuid := gen_random_uuid(); v_notes text[] := '{}'; s public.services;
begin
  if v_status is null or v_status not in ('draft', 'issued', 'void') then raise exception 'El estado tiene que ser borrador, emitida o anulada'; end if;
  entity := private.import_find(b, 'invoice', coalesce(private.txt(r, 'external_id'), v_number));
  if entity is not null then outcome := 'skipped'; message := 'Ya se importó antes'; return; end if;
  if v_status = 'void' then outcome := 'skipped'; message := 'Anulada en el origen: no se importa'; return; end if;

  select * into bus from public.businesses where id = b.business_id;
  if private.txt(r, 'client') is null then raise exception 'La factura no tiene cliente en el origen'; end if;
  select * into c from public.clients where id = private.import_business_client(b, r->>'client');
  if c.id is null then raise exception 'El cliente «%» no está en este negocio ni en el archivo de clientes', private.txt(r, 'client'); end if;
  i.currency := upper(coalesce(private.txt(r, 'currency'), bus.base_currency));
  select decimal_places into d from public.currencies where code = i.currency and active;
  if d is null then raise exception 'La moneda % no está activa', i.currency; end if;

  if v_status = 'issued' then
    if v_number is null then raise exception 'Una factura emitida necesita su número'; end if;
    if v_number !~ ('^' || bus.invoice_prefix || '-0*[1-9]\d{0,7}$') then
      raise exception 'El número % no sigue la serie %- de este negocio', v_number, bus.invoice_prefix;
    end if;
    i.sequence_number := substring(v_number from '\d+$')::int;
    if exists (select 1 from public.invoices x where x.business_id = b.business_id and x.import_reverted_at is null
               and (x.invoice_number = v_number or x.sequence_number = i.sequence_number)) then
      raise exception 'El número % ya existe en este negocio', v_number;
    end if;
  end if;

  i.issue_date := private.date_input(r, 'issue_date', 'La fecha de emisión');
  i.due_date := private.date_input(r, 'due_date', 'El vencimiento');
  i.service_period_start := private.date_input(r, 'period_start', 'El inicio del período');
  i.service_period_end := private.date_input(r, 'period_end', 'El fin del período');
  if v_status = 'issued' and i.issue_date is null then raise exception 'Falta la fecha de emisión'; end if;
  if i.issue_date > private.today(b.organization_id) and v_status = 'issued' then raise exception 'La fecha de emisión está en el futuro'; end if;
  if i.due_date < i.issue_date then raise exception 'El vencimiento es anterior a la emisión'; end if;
  if (i.service_period_start is null) <> (i.service_period_end is null) or i.service_period_end < i.service_period_start then
    raise exception 'El período de servicio no es válido';
  end if;

  v_total := private.decimal_input(r, 'total', d, 'El total');
  if v_lines is null then
    if v_total is null then raise exception 'La factura no tiene líneas ni total'; end if;
    v_lines := jsonb_build_array(jsonb_build_object('description', 'Servicios (sin detalle en el origen)', 'quantity', '1', 'unit_price', r->>'total'));
    v_notes := v_notes || 'Sin líneas en el origen: entra con una sola por el total'::text;
  end if;
  if jsonb_array_length(v_lines) > 200 then raise exception 'Una factura admite hasta 200 líneas'; end if;

  i.id := gen_random_uuid();
  insert into public.invoices (id, organization_id, business_id, client_id, currency, issue_date, due_date, service_period_start,
    service_period_end, notes, terms, internal_notes, contract_number, created_by, import_batch_id)
  values (i.id, b.organization_id, b.business_id, c.id, i.currency, i.issue_date, i.due_date, i.service_period_start, i.service_period_end,
    private.txt(r, 'notes'), private.txt(r, 'terms'),
    nullif(concat_ws(E'\n', private.txt(r, 'internal_notes'),
      case when v_status = 'draft' and v_number is not null then 'Número del borrador en el origen: ' || v_number end,
      case when private.txt(r, 'original_name') is not null then 'Nombre en el origen: ' || private.txt(r, 'original_name') end), ''),
    private.txt(r, 'contract_number'), auth.uid(), b.id);

  i.subtotal := 0;
  for l, n in select value, ordinality from jsonb_array_elements(v_lines) with ordinality loop
    v_qty := coalesce(private.decimal_input(l, 'quantity', 3, format('Línea %s: la cantidad', n)), 1);
    v_price := private.decimal_input(l, 'unit_price', d, format('Línea %s: el precio', n));
    v_disc := coalesce(private.decimal_input(l, 'discount', d, format('Línea %s: el descuento', n)), 0);
    v_desc := private.txt(l, 'description');
    v_url := private.txt(l, 'drive_url');
    if v_qty <= 0 then raise exception 'Línea %: la cantidad tiene que ser mayor que cero', n; end if;
    if v_price is null then raise exception 'Línea %: falta el precio', n; end if;
    if v_desc is null then raise exception 'Línea %: falta la descripción', n; end if;
    if v_disc > v_qty * v_price then raise exception 'Línea %: el descuento supera el importe', n; end if;
    if v_url is not null and (v_url !~ '^https://[^[:space:]<>"]+$' or length(v_url) > 2000) then
      raise exception 'Línea %: el enlace no es una dirección https válida', n;
    end if;
    v_end := null;
    if private.txt(l, 'end_client') is not null then
      if c.client_type <> 'agency' then raise exception 'Línea %: hay cliente final, pero «%» no está marcado como agencia', n, c.name; end if;
      v_end := private.import_business_client(b, l->>'end_client');
      if v_end is null then raise exception 'Línea %: el cliente final «%» no está en el archivo de clientes', n, private.txt(l, 'end_client'); end if;
      insert into public.agency_clients (organization_id, agency_id, end_client_id, created_by)
      values (b.organization_id, c.id, v_end, auth.uid()) on conflict do nothing;
    end if;
    s := null;
    if private.txt(l, 'service') is not null then
      select * into s from public.services where business_id = b.business_id and lower(btrim(name)) = lower(private.txt(l, 'service'));
    end if;
    v_from := private.date_input(l, 'period_start', format('Línea %s: el inicio del período', n));
    v_to := private.date_input(l, 'period_end', format('Línea %s: el fin del período', n));
    v_line := round(v_qty * v_price - v_disc, d);
    i.subtotal := i.subtotal + v_line;
    v_ldisc := v_ldisc + v_disc;
    insert into public.invoice_items (organization_id, business_id, invoice_id, end_client_id, service_id, service_name, unit, description,
      quantity, unit_price, line_discount, line_total, drive_url, notes, sort_order, service_period_start, service_period_end)
    values (b.organization_id, b.business_id, i.id, v_end, s.id, s.name, s.unit, v_desc, v_qty, v_price, v_disc, v_line, v_url,
      private.txt(l, 'notes'), n::int, v_from, v_to);
  end loop;

  i.invoice_discount := coalesce(private.decimal_input(r, 'invoice_discount', d, 'El descuento'), 0);
  if i.invoice_discount > i.subtotal then raise exception 'El descuento supera el subtotal'; end if;
  i.total := i.subtotal - i.invoice_discount;
  -- El total del origen manda: si las líneas no lo dan, la factura no entra.
  if v_total is not null and v_total <> i.total then
    raise exception 'Las líneas suman % y el total del origen es %', round(i.total, d), round(v_total, d);
  end if;
  if v_status = 'issued' and i.total <= 0 then raise exception 'El total tiene que ser mayor que cero'; end if;

  update public.invoices set subtotal = i.subtotal, invoice_discount = i.invoice_discount, discount_total = v_ldisc + i.invoice_discount, total = i.total
  where id = i.id;
  if v_status = 'issued' then
    update public.invoices set status = 'issued', invoice_number = v_number, sequence_number = i.sequence_number, issued_at = now(), issued_by = auth.uid()
    where id = i.id returning * into i;
    v_doc := private.invoice_document(i);
    insert into public.invoice_snapshots (id, organization_id, business_id, invoice_id, version, payload, content_sha256, created_by)
    values (v_snap, i.organization_id, i.business_id, i.id, 1, v_doc, sha256(convert_to(v_doc::text, 'UTF8')), auth.uid());
    update public.invoices set current_snapshot_id = v_snap where id = i.id;
    if i.due_date is null then v_notes := v_notes || 'Sin vencimiento en el origen'::text; end if;
  elsif v_number is not null then
    v_notes := v_notes || ('Entra como borrador: recibirá número al emitirla (en el origen era ' || v_number || ')');
  end if;
  entity := i.id; outcome := 'imported'; message := nullif(array_to_string(v_notes, '. '), '');
end $$;

create function private.import_payment(b public.import_batches, r jsonb, out entity uuid, out outcome text, out message text)
language plpgsql security definer set search_path = ''
as $$
declare i public.invoices; d int; v_amount numeric; v_date date; v_left numeric; v_method uuid; v_cur text;
begin
  entity := private.import_find(b, 'payment', private.txt(r, 'external_id'));
  if entity is not null then outcome := 'skipped'; message := 'Ya se importó antes'; return; end if;
  if private.txt(r, 'invoice') is null then raise exception 'Falta la factura del cobro'; end if;
  select * into i from public.invoices where id = private.import_find(b, 'invoice', r->>'invoice') for update;
  if i.id is null then raise exception 'La factura % no se importó', private.txt(r, 'invoice'); end if;
  if i.status <> 'issued' then raise exception 'La factura % no está emitida: no admite cobros', private.txt(r, 'invoice'); end if;
  v_cur := upper(coalesce(private.txt(r, 'currency'), i.currency));
  if v_cur <> i.currency then
    raise exception 'El cobro está en % y la factura en %: regístralo a mano con su tasa', v_cur, i.currency;
  end if;
  select decimal_places into d from public.currencies where code = i.currency;
  v_amount := private.decimal_input(r, 'amount', d, 'El importe');
  if v_amount is null or v_amount <= 0 then raise exception 'El importe tiene que ser mayor que cero'; end if;
  v_date := private.date_input(r, 'date', 'La fecha del cobro');
  if v_date > private.today(b.organization_id) then raise exception 'La fecha del cobro está en el futuro'; end if;
  v_left := i.total - private.invoice_applied(i.id);
  if v_amount > v_left then raise exception 'El cobro de % supera lo que queda por cobrar de % (%)', round(v_amount, d), i.invoice_number, round(v_left, d); end if;
  if private.txt(r, 'method') is not null then
    select id into v_method from public.payment_methods where business_id = b.business_id and lower(btrim(name)) = lower(private.txt(r, 'method'));
  end if;
  insert into public.payments (organization_id, business_id, client_id, amount, currency, payment_date, method_id, reference, notes, created_by, import_batch_id)
  values (b.organization_id, b.business_id, i.client_id, v_amount, i.currency, v_date, v_method, private.txt(r, 'reference'),
    nullif(concat_ws(E'\n', private.txt(r, 'notes'),
      case when v_method is null and private.txt(r, 'method') is not null then 'Método en el origen: ' || private.txt(r, 'method') end), ''), auth.uid(), b.id)
  returning id into entity;
  insert into public.payment_allocations (organization_id, business_id, payment_id, invoice_id, amount_from_payment, amount_applied, created_by)
  values (b.organization_id, b.business_id, entity, i.id, v_amount, v_amount, auth.uid());
  outcome := 'imported';
  message := case when v_date is null then 'Sin fecha en el origen: salda la factura, pero no entra en el flujo de caja' end;
end $$;

create function private.import_expense(b public.import_batches, r jsonb, out entity uuid, out outcome text, out message text)
language plpgsql security definer set search_path = ''
as $$
declare k public.expense_categories; d int; v_cur text; v_amount numeric; v_date date; v_due date; v_paid date; v_client uuid; v_today date := private.today(b.organization_id);
begin
  entity := private.import_find(b, 'expense', private.txt(r, 'external_id'));
  if entity is not null then outcome := 'skipped'; message := 'Ya se importó antes'; return; end if;
  if private.txt(r, 'description') is null then raise exception 'Falta la descripción del gasto'; end if;
  select * into k from public.expense_categories where business_id = b.business_id and lower(btrim(name)) = lower(private.txt(r, 'category'));
  if k.id is null then raise exception 'La categoría «%» no existe en este negocio', coalesce(private.txt(r, 'category'), 'vacía'); end if;
  if private.txt(r, 'client') is not null then
    v_client := private.import_business_client(b, r->>'client');
    if v_client is null then raise exception 'El cliente «%» no está en este negocio', private.txt(r, 'client'); end if;
  end if;
  v_cur := upper(private.txt(r, 'currency'));
  select decimal_places into d from public.currencies where code = v_cur and active;
  if d is null then raise exception 'La moneda del gasto falta o no está activa'; end if;
  v_amount := private.decimal_input(r, 'amount', d, 'El importe');
  if v_amount is null or v_amount <= 0 then raise exception 'El importe tiene que ser mayor que cero'; end if;
  v_date := private.date_input(r, 'date', 'La fecha del gasto');
  v_due := private.date_input(r, 'due_date', 'El vencimiento');
  v_paid := private.date_input(r, 'paid_date', 'La fecha del pago');
  if v_date is null then raise exception 'Falta la fecha del gasto'; end if;
  if greatest(v_date, v_paid) > v_today then raise exception 'Es un gasto futuro: todavía no ha ocurrido'; end if;
  insert into public.expenses (organization_id, business_id, category_id, cost_type, client_id, description, amount, currency, expense_date,
    due_date, notes, created_by, import_batch_id)
  values (b.organization_id, b.business_id, k.id, k.cost_type, v_client, private.txt(r, 'description'), v_amount, v_cur, v_date, v_due,
    private.txt(r, 'notes'), auth.uid(), b.id)
  returning id into entity;
  if v_paid is not null then
    insert into public.expense_disbursements (organization_id, business_id, expense_id, amount, currency, amount_applied, payment_date, reference, created_by)
    values (b.organization_id, b.business_id, entity, v_amount, v_cur, v_amount, v_paid, private.txt(r, 'reference'), auth.uid());
  else
    message := 'Sin fecha de pago: queda pendiente de pagar';
  end if;
  outcome := 'imported';
end $$;

-- ───────────────────────── la importación

create function private.import_apply(b public.import_batches, p jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  k text; r jsonb; v_ext text; v_lines jsonb; v_mine jsonb; v_keys text[]; v_err text; x record; v_max int; v_seen jsonb := '{}'::jsonb; v_next int; v_used text[] := '{}';
begin
  -- Líneas agrupadas por la factura a la que dicen pertenecer.
  select jsonb_object_agg(s.k, s.a) into v_lines
  from (select lower(btrim(coalesce(e->>'invoice', ''))) as k, jsonb_agg(e order by o) as a
        from jsonb_array_elements(coalesce(p->'line', '[]'::jsonb)) with ordinality t(e, o) group by 1) s;
  v_lines := coalesce(v_lines, '{}'::jsonb);

  foreach k in array array['client', 'invoice', 'payment', 'expense'] loop
    for r in select e from jsonb_array_elements(coalesce(p->k, '[]'::jsonb)) with ordinality t(e, o) order by o loop
      v_ext := private.txt(r, 'external_id');
      if v_ext is null and k = 'client' then v_ext := private.txt(r, 'name'); end if;
      if v_ext is null and k = 'invoice' then v_ext := private.txt(r, 'number'); end if;
      -- Sin identificador en el archivo: el contenido de la fila y cuántas iguales van ya.
      if v_ext is null and k in ('payment', 'expense') then
        v_ext := md5(((r - 'n' - 'raw'))::text);
        v_seen := v_seen || jsonb_build_object(v_ext, coalesce((v_seen->>v_ext)::int, 0) + 1);
        v_ext := v_ext || '-' || (v_seen->>v_ext);
      end if;
      r := r || jsonb_build_object('external_id', v_ext);
      v_keys := array[lower(v_ext), lower(private.txt(r, 'number'))];
      v_mine := null;
      if k = 'invoice' then v_mine := coalesce(v_lines->v_keys[1], v_lines->v_keys[2]); end if;
      v_err := null;
      begin
        if exists (select 1 from public.import_rows y where y.batch_id = b.id and y.kind = k and lower(y.external_id) = lower(v_ext) and y.outcome <> 'failed') then
          raise exception 'Repetida en el archivo: «%» ya apareció antes', v_ext;
        end if;
        if k = 'client' then select * into x from private.import_client(b, r);
        elsif k = 'invoice' then select * into x from private.import_invoice(b, r, v_mine);
        elsif k = 'payment' then select * into x from private.import_payment(b, r);
        else select * into x from private.import_expense(b, r); end if;
      exception
        when raise_exception then v_err := sqlerrm;
        when check_violation or string_data_right_truncation or not_null_violation then v_err := 'Un dato de la fila no cumple el formato (' || sqlerrm || ')';
      end;
      if v_err is null then
        perform private.import_log(b, k, r, v_ext, x.outcome, x.message, x.entity);
      else
        perform private.import_log(b, k, r, v_ext, 'failed', v_err, null);
      end if;
      if v_mine is not null then
        insert into public.import_rows (organization_id, business_id, batch_id, source, kind, row_number, original, data, outcome, message, entity_id)
        select b.organization_id, b.business_id, b.id, b.source, 'line', coalesce((l->>'n')::int, 0), coalesce(l->'raw', '{}'::jsonb), l - 'raw' - 'n',
               case when v_err is null then x.outcome else 'failed' end,
               case when v_err is not null then 'Su factura no se importó' when x.outcome = 'skipped' then x.message end,
               case when v_err is null then x.entity end
        from jsonb_array_elements(v_mine) l;
        v_used := v_used || v_keys;
      end if;
    end loop;
  end loop;
  insert into public.import_rows (organization_id, business_id, batch_id, source, kind, row_number, original, data, outcome, message)
  select b.organization_id, b.business_id, b.id, b.source, 'line', coalesce((l->>'n')::int, 0), coalesce(l->'raw', '{}'::jsonb), l - 'raw' - 'n', 'failed',
         'La factura ' || coalesce(private.txt(l, 'invoice'), '(vacía)') || ' no está en el archivo de facturas'
  from jsonb_each(v_lines) g, jsonb_array_elements(g.value) l where g.key <> all (array_remove(v_used, null));

  -- La numeración sigue después del mayor número del origen, también si era un borrador (D-006).
  select max(substring(y.data->>'number' from '\d+$')::int) into v_max from public.import_rows y join public.businesses z on z.id = y.business_id
  where y.batch_id = b.id and y.kind = 'invoice' and upper(y.data->>'number') ~ ('^' || z.invoice_prefix || '-0*[1-9]\d{0,7}$');
  if v_max is not null then
    insert into public.invoice_sequences (business_id, organization_id) values (b.business_id, b.organization_id) on conflict (business_id) do nothing;
    select next_number into v_next from public.invoice_sequences where business_id = b.business_id for update;
    update public.import_batches set previous_next_number = v_next where id = b.id;
    update public.invoice_sequences set next_number = greatest(v_next, v_max + 1) where business_id = b.business_id;
  end if;

  update public.import_batches set
    counts = (select coalesce(jsonb_object_agg(g.kind, g.c), '{}'::jsonb) from (
      select s.kind, jsonb_object_agg(s.outcome, s.n) as c from (
        select y.kind, y.outcome, count(*)::int as n from public.import_rows y where y.batch_id = b.id group by 1, 2) s group by s.kind) g),
    reconciliation = private.import_reconcile(b.id)
  where id = b.id;
end $$;

-- Origen frente a sistema: lo que dice el archivo y lo que quedó guardado, por cliente, por mes y en gastos.
-- El origen se suma desde las filas originales, entren o no: una factura que falló aparece como diferencia.
create function private.import_reconcile(p_batch uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  with rows as materialized (select * from public.import_rows where batch_id = p_batch
  ), pays as (
    select lower(btrim(data->>'invoice')) as ref, sum(private.import_num(data->>'amount')) as paid from rows where kind = 'payment' group by 1
  ), lines as (
    select lower(btrim(data->>'invoice')) as ref,
           sum(coalesce(private.import_num(data->>'quantity'), 1) * private.import_num(data->>'unit_price') - coalesce(private.import_num(data->>'discount'), 0)) as total
    from rows where kind = 'line' group by 1
  ), inv as (
    select r.id, r.data->>'number' as number, coalesce(private.txt(r.data, 'client'), 'Sin cliente') as client, r.data->>'status' as status,
           upper(coalesce(private.txt(r.data, 'currency'), b.base_currency::text)) as currency,
           coalesce(left(coalesce(private.txt(r.data, 'period_end'), private.txt(r.data, 'issue_date')), 7), 'Sin fecha') as month,
           coalesce(private.import_num(r.data->>'total'), l1.total, l2.total, 0) as s_total,
           coalesce(p1.paid, 0) + case when lower(r.data->>'number') is distinct from lower(r.external_id) then coalesce(p2.paid, 0) else 0 end as s_paid,
           private.import_num(r.data->>'balance') as s_balance, i.id as sys,
           coalesce(i.total, 0) as y_total, case when i.id is null then 0 else private.invoice_applied(i.id) end as y_paid
    from rows r join public.businesses b on b.id = r.business_id
    left join public.invoices i on i.id = r.entity_id
    left join pays p1 on p1.ref = lower(r.external_id) left join pays p2 on p2.ref = lower(r.data->>'number')
    left join lines l1 on l1.ref = lower(r.external_id) left join lines l2 on l2.ref = lower(r.data->>'number')
    where r.kind = 'invoice' and r.data->>'status' in ('issued', 'draft')
  ), v as (
    select inv.*, case when status = 'issued' then coalesce(s_balance, s_total - s_paid) else 0 end as s_bal,
           case when status = 'issued' then y_total - y_paid else 0 end as y_bal from inv
  ), ex as (
    select upper(r.data->>'currency') as currency, count(*)::int as n, sum(coalesce(private.import_num(r.data->>'amount'), 0)) as s, sum(coalesce(e.amount, 0)) as y,
           count(e.id)::int as yn
    from rows r left join public.expenses e on e.id = r.entity_id where r.kind = 'expense' group by 1
  )
  select jsonb_build_object(
    'clients', (select coalesce(jsonb_agg(to_jsonb(g) order by g.client, g.currency), '[]'::jsonb) from (
      select client, currency, count(*)::int as invoices, count(sys)::int as system_invoices, round(sum(s_total), 2)::text as total, round(sum(y_total), 2)::text as system_total,
             round(sum(s_paid), 2)::text as paid, round(sum(y_paid), 2)::text as system_paid, round(sum(s_bal), 2)::text as balance, round(sum(y_bal), 2)::text as system_balance
      from v where status = 'issued' group by client, currency) g),
    'months', (select coalesce(jsonb_agg(to_jsonb(g) order by g.month, g.currency), '[]'::jsonb) from (
      select month, currency, count(*)::int as invoices, count(sys)::int as system_invoices, round(sum(s_total), 2)::text as total, round(sum(y_total), 2)::text as system_total,
             round(sum(s_bal), 2)::text as balance, round(sum(y_bal), 2)::text as system_balance
      from v where status = 'issued' group by month, currency) g),
    'totals', (select coalesce(jsonb_agg(to_jsonb(g) order by g.status desc, g.currency), '[]'::jsonb) from (
      select status, currency, count(*)::int as invoices, count(sys)::int as system_invoices, round(sum(s_total), 2)::text as total, round(sum(y_total), 2)::text as system_total,
             round(sum(s_paid), 2)::text as paid, round(sum(y_paid), 2)::text as system_paid, round(sum(s_bal), 2)::text as balance, round(sum(y_bal), 2)::text as system_balance
      from v group by status, currency) g),
    'expenses', (select coalesce(jsonb_agg(jsonb_build_object('currency', currency, 'count', n, 'system_count', yn, 'total', round(s, 2)::text, 'system_total', round(y, 2)::text) order by currency), '[]'::jsonb) from ex),
    'differences', (select coalesce(jsonb_agg(jsonb_build_object('number', number, 'client', client, 'currency', currency, 'total', round(s_total, 2)::text,
        'system_total', round(y_total, 2)::text, 'balance', round(s_bal, 2)::text, 'system_balance', round(y_bal, 2)::text) order by number), '[]'::jsonb)
      from v where s_total <> y_total or s_bal <> y_bal or sys is null))
$$;

create function private.import_report(p_batch uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id', b.id, 'organization_id', b.organization_id, 'business_id', b.business_id, 'source', b.source, 'label', b.label,
    'status', b.status, 'created_at', b.created_at, 'created_by', (select coalesce(nullif(btrim(f.full_name), ''), 'Usuario') from public.profiles f where f.id = b.created_by),
    'reverted_at', b.reverted_at, 'revert_reason', b.revert_reason, 'counts', b.counts, 'reconciliation', b.reconciliation,
    'next_number', (select q.next_number from public.invoice_sequences q where q.business_id = b.business_id),
    'issues_total', (select count(*)::int from public.import_rows r where r.batch_id = b.id and (r.outcome in ('failed', 'skipped') or r.message is not null) and r.kind <> 'line'),
    'issues', (select coalesce(jsonb_agg(jsonb_build_object('kind', s.kind, 'row', s.row_number, 'ref', s.ref, 'outcome', s.outcome, 'message', s.message, 'entity_id', s.entity_id)
                                         order by s.rank, s.k, s.row_number), '[]'::jsonb)
      from (select r.kind, r.row_number, r.outcome, r.message, r.entity_id, x.rank, array_position(array['client', 'invoice', 'line', 'payment', 'expense'], r.kind) as k,
                   coalesce(r.data->>'number', r.data->>'name', r.data->>'invoice', r.data->>'description', r.external_id) as ref
            from public.import_rows r cross join lateral (select case r.outcome when 'failed' then 1 when 'skipped' then 2 else 3 end as rank) x
            where r.batch_id = b.id and (r.outcome in ('failed', 'skipped') or r.message is not null)
              -- Las líneas de una factura que falló u omitió ya se explican en la factura.
              and (r.kind <> 'line' or r.message like 'La factura %')
            order by x.rank, k, r.row_number limit 500) s))
  from public.import_batches b where b.id = p_batch
$$;

-- p: business_id, source, label, dry_run, idempotency_key y rows {client, invoice, line, payment, expense}.
create function public.run_import(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  bus public.businesses; b public.import_batches; v_dry boolean := coalesce((p->>'dry_run')::boolean, true);
  v_key uuid := private.txt(p, 'idempotency_key')::uuid; v_prev jsonb; v_rows jsonb := coalesce(p->'rows', '{}'::jsonb); v_n int; v_out jsonb;
begin
  perform private.require_permission(private.txt(p, 'business_id')::uuid, 'import.run');
  select * into bus from public.businesses where id = private.txt(p, 'business_id')::uuid;
  if not bus.active then raise exception 'El negocio está inactivo: no se puede importar en él'; end if;
  if coalesce(private.txt(p, 'source'), '') not in ('v1', 'notion', 'csv') then raise exception 'Elige de dónde vienen los datos'; end if;
  if jsonb_typeof(v_rows) <> 'object' or exists (select 1 from jsonb_each(v_rows) e where e.key not in ('client', 'invoice', 'line', 'payment', 'expense') or jsonb_typeof(e.value) <> 'array') then
    raise exception 'El archivo no tiene el formato esperado';
  end if;
  select coalesce(sum(jsonb_array_length(e.value)), 0) into v_n from jsonb_each(v_rows) e;
  if v_n = 0 then raise exception 'No hay filas que importar'; end if;
  if v_n > 1000 then raise exception 'Cada importación admite hasta 1000 filas: divídela'; end if;
  if not v_dry then
    if v_key is null then raise exception 'Recarga la página e inténtalo de nuevo'; end if;
    v_prev := private.idem_begin(v_key, 'run_import', p);
    if v_prev is not null then return v_prev; end if;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('import:' || bus.id::text, 0));

  perform set_config('app.audit_reason', 'Importación: ' || left(coalesce(private.txt(p, 'label'), private.txt(p, 'source')), 120), true);
  begin
    insert into public.import_batches (organization_id, business_id, source, label, created_by)
    values (bus.organization_id, bus.id, private.txt(p, 'source'), left(coalesce(private.txt(p, 'label'), private.txt(p, 'source')), 120), auth.uid())
    returning * into b;
    perform private.import_apply(b, v_rows);
    set constraints all immediate;
    v_out := private.import_report(b.id);
    if v_dry then raise exception 'vista previa' using errcode = 'IMPDR'; end if;
  exception when sqlstate 'IMPDR' then
    v_out := v_out || jsonb_build_object('id', null);  -- todo lo anterior se ha deshecho
  end;
  set constraints all deferred;
  perform set_config('app.audit_reason', '', true);
  if v_dry then return v_out; end if;
  return private.idem_end(v_key, v_out);
end $$;

-- ───────────────────────── lectura y deshacer

create function public.list_imports(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_ids uuid[];
begin
  perform private.require_session();
  v_ids := array(select id from public.businesses where organization_id = p_org and id in (select private.business_ids('import.run')));
  if cardinality(v_ids) = 0 then raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'import.run'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'business_id', b.business_id, 'source', b.source, 'label', b.label, 'status', b.status,
                 'created_at', b.created_at, 'counts', b.counts, 'differences', jsonb_array_length(b.reconciliation->'differences')) order by b.created_at desc), '[]'::jsonb)
          from (select * from public.import_batches where business_id = any (v_ids) order by created_at desc limit 50) b);
end $$;

create function public.get_import(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_bus uuid;
begin
  perform private.require_session();
  select business_id into v_bus from public.import_batches where id = p_id;
  if v_bus is null or not private.has_permission(v_bus, 'import.run') then
    raise exception 'Esa importación no existe o no tienes acceso' using errcode = '42501';
  end if;
  return private.import_report(p_id);
end $$;

-- Deshace una importación entera o nada. Si después se trabajó sobre lo importado, se niega y dice sobre qué.
create function public.revert_import(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare b public.import_batches; v_reason text := private.txt(p, 'reason'); v_key uuid := private.txt(p, 'idempotency_key')::uuid; v_prev jsonb; v_ref text; v_why text; v_max int;
begin
  perform private.require_session();
  select * into b from public.import_batches where id = private.txt(p, 'id')::uuid for update;
  if b.id is null or not private.has_permission(b.business_id, 'import.run') then
    raise exception 'Esa importación no existe o no tienes acceso' using errcode = '42501';
  end if;
  v_prev := private.idem_begin(v_key, 'revert_import', p);
  if v_prev is not null then return v_prev; end if;
  if b.status <> 'applied' then raise exception 'Esta importación ya se deshizo'; end if;
  if v_reason is null or length(v_reason) < 3 then raise exception 'Escribe el motivo'; end if;
  if length(v_reason) > 300 then raise exception 'El motivo admite hasta 300 caracteres'; end if;
  perform pg_advisory_xact_lock(hashtextextended('import:' || b.business_id::text, 0));
  perform 1 from public.invoices where import_batch_id = b.id order by id for update;

  select coalesce(i.invoice_number, 'un borrador'),
         case when r.data->>'status' = 'draft' and i.status <> 'draft' then 'era un borrador y ya se emitió' else 'tiene cobros que no son de esta importación' end
    into v_ref, v_why
  from public.invoices i join public.import_rows r on r.batch_id = b.id and r.kind = 'invoice' and r.entity_id = i.id
  where i.import_batch_id = b.id and ((r.data->>'status' = 'draft' and i.status <> 'draft') or exists (
    select 1 from public.payment_allocations a join public.payments y on y.id = a.payment_id
    where a.invoice_id = i.id and a.status = 'active' and y.import_batch_id is distinct from b.id)) limit 1;
  if v_ref is not null then raise exception 'No se puede deshacer: % %', v_ref, v_why; end if;
  select e.description into v_ref from public.expenses e where e.import_batch_id = b.id and e.status <> 'void'
    and exists (select 1 from public.expense_disbursements x where x.expense_id = e.id and x.status = 'confirmed' and x.created_at > b.created_at) limit 1;
  if v_ref is not null then raise exception 'No se puede deshacer: el gasto «%» tiene pagos posteriores a la importación', v_ref; end if;

  perform set_config('app.audit_action', 'void', true);
  perform set_config('app.audit_reason', 'Importación deshecha: ' || v_reason, true);
  v_why := 'Importación deshecha: ' || v_reason;
  update public.payment_allocations a set status = 'reversed', reversed_at = now(), reversed_by = auth.uid(), reverse_reason = v_why
  from public.payments y where y.id = a.payment_id and y.import_batch_id = b.id and a.status = 'active';
  update public.payments set status = 'void', voided_at = now(), voided_by = auth.uid(), void_reason = v_why, import_reverted_at = now()
  where import_batch_id = b.id and status = 'confirmed';
  update public.payments set import_reverted_at = now() where import_batch_id = b.id and import_reverted_at is null;
  update public.invoices set status = 'void', voided_at = now(), voided_by = auth.uid(), void_reason = v_why, import_reverted_at = now()
  where import_batch_id = b.id and status = 'issued';
  update public.invoices set import_reverted_at = now() where import_batch_id = b.id and status = 'void' and import_reverted_at is null;
  update public.expense_disbursements x set status = 'void', voided_at = now(), voided_by = auth.uid(), void_reason = v_why
  from public.expenses e where e.id = x.expense_id and e.import_batch_id = b.id and x.status = 'confirmed';
  update public.expenses set status = 'void', voided_at = now(), voided_by = auth.uid(), void_reason = v_why, import_reverted_at = now()
  where import_batch_id = b.id and status <> 'void';
  perform set_config('app.audit_action', '', true);
  -- Un borrador sí se elimina: nunca fue una factura (el original sigue en import_rows).
  delete from public.invoices where import_batch_id = b.id and status = 'draft';
  -- Las fichas que creó esta importación y que nadie más usa quedan archivadas.
  update public.clients c set status = 'archived'
  from public.import_rows r
  where r.batch_id = b.id and r.kind = 'client' and r.outcome = 'imported' and c.id = r.entity_id and c.status = 'active'
    and not exists (select 1 from public.invoices i where i.client_id = c.id and i.import_reverted_at is null)
    and not exists (select 1 from public.invoice_items t join public.invoices i on i.id = t.invoice_id where t.end_client_id = c.id and i.import_reverted_at is null)
    and not exists (select 1 from public.payments y where y.client_id = c.id and y.import_reverted_at is null)
    and not exists (select 1 from public.expenses e where e.client_id = c.id and e.import_reverted_at is null)
    and not exists (select 1 from public.client_users u where u.client_id = c.id);

  if b.previous_next_number is not null then
    select coalesce(max(sequence_number), 0) into v_max from public.invoices where business_id = b.business_id and import_reverted_at is null;
    update public.invoice_sequences set next_number = greatest(b.previous_next_number, v_max + 1) where business_id = b.business_id;
  end if;
  update public.import_rows set outcome = 'reverted' where batch_id = b.id and outcome = 'imported';
  update public.import_batches set status = 'reverted', reverted_at = now(), reverted_by = auth.uid(), revert_reason = v_reason where id = b.id;
  perform set_config('app.audit_reason', '', true);
  return private.idem_end(v_key, jsonb_build_object('id', b.id, 'status', 'reverted'));
end $$;

-- ───────────────────────── permisos de ejecución

revoke execute on function
  private.import_num(text), private.import_log(public.import_batches, text, jsonb, text, text, text, uuid),
  private.import_find(public.import_batches, text, text), private.import_business_client(public.import_batches, text),
  private.import_client(public.import_batches, jsonb), private.import_invoice(public.import_batches, jsonb, jsonb),
  private.import_payment(public.import_batches, jsonb), private.import_expense(public.import_batches, jsonb),
  private.import_apply(public.import_batches, jsonb), private.import_reconcile(uuid), private.import_report(uuid),
  public.run_import(jsonb), public.list_imports(uuid), public.get_import(uuid), public.revert_import(jsonb)
from public, anon, authenticated;
grant execute on function public.run_import(jsonb), public.list_imports(uuid), public.get_import(uuid), public.revert_import(jsonb) to authenticated;
