-- Sistema Financiero 2027 · Fase 4 · Pagos
-- Cobros, asignaciones a facturas, métodos de cobro y comprobantes.
-- Un cobro conserva su importe y su moneda; lo no asignado es crédito del cliente (D-017).
-- Nada se edita ni se borra: se revierte la asignación o se anula el cobro, con motivo (D-011).

-- ───────────────────────── tablas

create table public.payment_methods (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id     uuid not null,
  name            text not null check (length(btrim(name)) between 1 and 80),
  kind            text not null default 'other'
                  check (kind in ('bank_transfer', 'cash', 'paypal', 'binance', 'card', 'other')),
  active          boolean not null default true,
  sort_order      int not null default 0,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (business_id, id),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict
);
create unique index payment_methods_name_unique on public.payment_methods (business_id, lower(btrim(name)));

create table public.payments (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id     uuid not null,
  client_id       uuid not null,
  amount          numeric(18,4) not null check (amount > 0),
  currency        char(3) not null references public.currencies(code),
  payment_date    date not null,
  method_id       uuid,
  reference       text check (length(reference) <= 120),
  notes           text check (length(notes) <= 2000),
  receipt_path    text check (length(receipt_path) <= 300),
  status          text not null default 'confirmed' check (status in ('confirmed', 'void')),
  idempotency_key uuid,
  voided_at       timestamptz,
  voided_by       uuid references auth.users(id) on delete set null,
  void_reason     text,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, idempotency_key),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict,
  foreign key (organization_id, client_id) references public.clients (organization_id, id) on delete restrict,
  foreign key (business_id, method_id) references public.payment_methods (business_id, id) on delete restrict,
  check (status <> 'void' or (void_reason is not null and voided_at is not null))
);
create index payments_list on public.payments (business_id, payment_date desc);
create index payments_client on public.payments (client_id);

-- Las dos FK compuestas obligan a que el cobro y la factura sean del mismo negocio (X10).
create table public.payment_allocations (
  id                  uuid primary key default gen_random_uuid(),
  organization_id     uuid not null,
  business_id         uuid not null,
  payment_id          uuid not null,
  invoice_id          uuid not null,
  amount_from_payment numeric(18,4) not null check (amount_from_payment > 0),  -- moneda del cobro
  amount_applied      numeric(18,4) not null check (amount_applied > 0),       -- moneda de la factura
  exchange_rate_id    uuid references public.exchange_rates(id) on delete restrict,
  rate_used           numeric(20,10) check (rate_used > 0),  -- 1 moneda del cobro = rate_used moneda de la factura
  status              text not null default 'active' check (status in ('active', 'reversed')),
  reversed_at         timestamptz,
  reversed_by         uuid references auth.users(id) on delete set null,
  reverse_reason      text,
  created_by          uuid references auth.users(id) on delete set null,
  created_at          timestamptz not null default now(),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict,
  foreign key (business_id, payment_id) references public.payments (business_id, id) on delete restrict,
  foreign key (business_id, invoice_id) references public.invoices (business_id, id) on delete restrict,
  -- D-009: misma moneda → sin tasa e importes iguales; monedas distintas → tasa obligatoria.
  check ((exchange_rate_id is null) = (rate_used is null)),
  check (exchange_rate_id is not null or amount_from_payment = amount_applied),
  check (status <> 'reversed' or (reverse_reason is not null and reversed_at is not null))
);
create index payment_allocations_invoice on public.payment_allocations (invoice_id) where status = 'active';
create index payment_allocations_payment on public.payment_allocations (payment_id) where status = 'active';

-- ───────────────────────── protecciones (valen también para quien se salte las funciones)

-- Un cobro confirmado solo puede anularse, y solo sin asignaciones activas. Un cobro anulado no cambia.
create function private.guard_payment() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then raise exception 'Un cobro no se elimina: se anula'; end if;
  if old.status = 'confirmed' and new.status = 'void'
     and (to_jsonb(new) - array['status', 'voided_at', 'voided_by', 'void_reason', 'updated_at'])
       = (to_jsonb(old) - array['status', 'voided_at', 'voided_by', 'void_reason', 'updated_at']) then
    if exists (select 1 from public.payment_allocations where payment_id = old.id and status = 'active') then
      raise exception 'Revierte las asignaciones antes de anular el cobro';
    end if;
    return new;
  end if;
  raise exception 'Un cobro registrado no se modifica: revierte sus asignaciones o anúlalo';
end $$;
create trigger guard before update or delete on public.payments
  for each row execute function private.guard_payment();

create function private.guard_allocation() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then raise exception 'Una asignación no se elimina: se revierte'; end if;
  if old.status = 'active' and new.status = 'reversed'
     and (to_jsonb(new) - array['status', 'reversed_at', 'reversed_by', 'reverse_reason'])
       = (to_jsonb(old) - array['status', 'reversed_at', 'reversed_by', 'reverse_reason']) then
    return new;
  end if;
  raise exception 'Una asignación no se modifica: se revierte';
end $$;
create trigger guard before update or delete on public.payment_allocations
  for each row execute function private.guard_allocation();

-- Segunda defensa de los invariantes, al final de la transacción (las funciones ya los comprueban con bloqueo).
create function private.check_allocation() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare pay public.payments; inv public.invoices;
begin
  select * into pay from public.payments where id = new.payment_id;
  select * into inv from public.invoices where id = new.invoice_id;
  if tg_op = 'INSERT' then
    if pay.status <> 'confirmed' then raise exception 'Solo se asigna un cobro confirmado'; end if;
    if inv.status <> 'issued' then raise exception 'Solo se asigna a facturas emitidas'; end if;
    if pay.organization_id <> new.organization_id or inv.client_id <> pay.client_id then
      raise exception 'El cobro y la factura deben ser del mismo cliente';
    end if;
    if (pay.currency = inv.currency) <> (new.exchange_rate_id is null) then
      raise exception 'La tasa de la asignación no corresponde a sus monedas';
    end if;
  end if;
  if (select coalesce(sum(amount_from_payment), 0) from public.payment_allocations
      where payment_id = pay.id and status = 'active') > pay.amount then
    raise exception 'Lo asignado supera el importe del cobro';
  end if;
  if (select coalesce(sum(amount_applied), 0) from public.payment_allocations
      where invoice_id = inv.id and status = 'active') > inv.total then
    raise exception 'Lo aplicado supera el total de la factura';
  end if;
  return null;
end $$;
create constraint trigger check_totals after insert or update on public.payment_allocations
  deferrable initially deferred for each row execute function private.check_allocation();

-- Una factura con cobros aplicados no se anula: primero se revierten las asignaciones.
create function private.guard_invoice_void() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.payment_allocations where invoice_id = old.id and status = 'active') then
    raise exception 'Esta factura tiene cobros aplicados: revierte las asignaciones antes de anularla';
  end if;
  return new;
end $$;
create trigger guard_void before update of status on public.invoices
  for each row when (new.status = 'void' and old.status <> 'void') execute function private.guard_invoice_void();

-- Un método de cobro usado no se borra (la FK lo impide); se desactiva.

-- ───────────────────────── mantenimiento y auditoría

create trigger touch before update on public.payment_methods for each row execute function private.touch_updated_at();
create trigger touch before update on public.payments        for each row execute function private.touch_updated_at();

create trigger audit after insert or update or delete on public.payment_methods     for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.payments            for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.payment_allocations for each row execute function private.audit_row();

-- Métodos de partida de cada negocio (se pueden renombrar o desactivar en Ajustes del negocio).
create function private.seed_payment_methods(p_business uuid) returns void
language sql security definer set search_path = ''
as $$
  insert into public.payment_methods (organization_id, business_id, name, kind, sort_order)
  select b.organization_id, b.id, m.name, m.kind, m.ord
  from public.businesses b
  cross join (values
    ('Transferencia bancaria', 'bank_transfer', 1),
    ('Efectivo', 'cash', 2),
    ('PayPal', 'paypal', 3),
    ('Binance', 'binance', 4)
  ) as m(name, kind, ord)
  where b.id = p_business
  on conflict do nothing
$$;

create function private.on_business_created_methods() returns trigger
language plpgsql security definer set search_path = ''
as $$ begin perform private.seed_payment_methods(new.id); return null; end $$;
create trigger seed_payment_methods after insert on public.businesses
  for each row execute function private.on_business_created_methods();

select private.seed_payment_methods(id) from public.businesses;

-- ───────────────────────── ayudantes

-- Cobrado aplicado a una factura: la suma de sus asignaciones activas (reemplaza el 0 de la Fase 3).
create or replace function private.invoice_applied(p_invoice uuid) returns numeric
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(amount_applied), 0)::numeric(18,4)
  from public.payment_allocations where invoice_id = p_invoice and status = 'active'
$$;

create function private.payment_allocated(p_payment uuid) returns numeric
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(amount_from_payment), 0)::numeric(18,4)
  from public.payment_allocations where payment_id = p_payment and status = 'active'
$$;

-- Ruta de un comprobante subido al bucket receipts: <negocio>/<carpeta>/<uuid>.<extensión>.
create function private.receipt_path_input(p jsonb, p_business uuid, p_folder text) returns text
language plpgsql immutable set search_path = ''
as $$
declare v text := private.txt(p, 'receipt_path');
begin
  if v is null then return null; end if;
  if v !~ ('^' || p_business::text || '/' || p_folder || '/[0-9a-f-]{36}\.(pdf|png|jpg|jpeg|webp)$') then
    raise exception 'El comprobante no es válido. Vuelve a subirlo';
  end if;
  return v;
end $$;

-- Valida y guarda las asignaciones de un cobro ya bloqueado. Bloquea las facturas en orden de id
-- (orden fijo: nunca hay interbloqueos) y rechaza toda la operación si algo no cuadra (A07).
create function private.apply_allocations(pay public.payments, p_items jsonb) returns int
language plpgsql security definer set search_path = ''
as $$
declare
  it        jsonb;
  inv       public.invoices;
  r         public.exchange_rates;
  v_ids     uuid[];
  v_inv     uuid;
  v_dp      int;
  v_di      int;
  v_amount  numeric;
  v_applied numeric;
  v_rate    numeric;
  v_base    text;
  v_used    numeric;
  v_sum     numeric := private.payment_allocated(pay.id);
  v_count   int := 0;
begin
  if p_items is null or jsonb_typeof(p_items) = 'null' then return 0; end if;
  if jsonb_typeof(p_items) <> 'array' then raise exception 'Las asignaciones no son válidas'; end if;
  if jsonb_array_length(p_items) = 0 then return 0; end if;
  if jsonb_array_length(p_items) > 50 then raise exception 'Un cobro se reparte como máximo entre 50 facturas'; end if;
  perform private.require_permission(pay.business_id, 'payments.allocate');

  begin
    v_ids := array(select (e->>'invoice_id')::uuid from jsonb_array_elements(p_items) e);
  exception when invalid_text_representation then
    raise exception 'Hay una factura que no es válida';
  end;
  if exists (select 1 from unnest(v_ids) x where x is null) then raise exception 'Hay una factura que no es válida'; end if;
  if cardinality(v_ids) <> (select count(distinct x) from unnest(v_ids) x) then
    raise exception 'Una factura aparece dos veces en el reparto';
  end if;
  perform 1 from public.invoices where id = any (v_ids) order by id for update;

  select decimal_places into v_dp from public.currencies where code = pay.currency;

  for it in select e from jsonb_array_elements(p_items) e loop
    v_inv := (it->>'invoice_id')::uuid;
    select * into inv from public.invoices where id = v_inv;
    if inv.id is null or inv.business_id <> pay.business_id then
      raise exception 'Esa factura no existe en este negocio';
    end if;
    if inv.status <> 'issued' then
      raise exception 'La factura % no está emitida: no se le puede aplicar un cobro', coalesce(inv.invoice_number, 'borrador');
    end if;
    if inv.client_id <> pay.client_id then
      raise exception 'La factura % es de otro cliente', inv.invoice_number;
    end if;
    v_amount := private.decimal_input(it, 'amount', v_dp, 'El importe asignado');
    if v_amount is null or v_amount <= 0 then
      raise exception 'Escribe cuánto del cobro va a la factura %', inv.invoice_number;
    end if;
    select decimal_places into v_di from public.currencies where code = inv.currency;

    select * into r from public.exchange_rates where false;
    v_used := null;
    if inv.currency = pay.currency then
      v_applied := v_amount;
    else
      if private.txt(it, 'exchange_rate_id') is not null then
        select * into r from public.exchange_rates
        where id = private.txt(it, 'exchange_rate_id')::uuid and organization_id = pay.organization_id
          and ((base = pay.currency and quote = inv.currency) or (base = inv.currency and quote = pay.currency));
        if r.id is null then raise exception 'La tasa elegida no corresponde a % y %', pay.currency, inv.currency; end if;
      elsif private.txt(it, 'rate') is not null then
        perform private.require_permission(pay.business_id, 'fx.override');
        v_rate := private.decimal_input(it, 'rate', 10, 'La tasa');
        v_base := upper(coalesce(private.txt(it, 'rate_base'), inv.currency));
        if v_rate is null or v_rate <= 0 then raise exception 'La tasa tiene que ser mayor que cero'; end if;
        if v_base not in (pay.currency, inv.currency) then raise exception 'La tasa no corresponde a % y %', pay.currency, inv.currency; end if;
        insert into public.exchange_rates (organization_id, base, quote, rate, effective_date, source, note, created_by)
        values (pay.organization_id, v_base, case when v_base = pay.currency then inv.currency else pay.currency end,
                v_rate, pay.payment_date, 'manual', 'Tasa usada al asignar un cobro', auth.uid())
        returning * into r;
      else
        -- X11: nunca se usa una tasa implícita.
        raise exception 'El cobro está en % y la factura % en %: indica la tasa para asignarlo',
          pay.currency, inv.invoice_number, inv.currency;
      end if;
      if r.base = pay.currency then
        v_used := r.rate;
        v_applied := round(v_amount * r.rate, v_di);
      else
        v_used := round(1 / r.rate, 10);
        v_applied := round(v_amount / r.rate, v_di);
      end if;
      if v_applied <= 0 then raise exception 'Con esa tasa no se aplica nada a la factura %', inv.invoice_number; end if;
    end if;

    if v_applied > inv.total - private.invoice_applied(inv.id) then
      raise exception 'A la factura % solo le quedan % % por cobrar', inv.invoice_number,
        round(inv.total - private.invoice_applied(inv.id), v_di), inv.currency;
    end if;
    v_sum := v_sum + v_amount;
    if v_sum > pay.amount then
      raise exception 'Lo asignado supera el importe del cobro (% %)', round(pay.amount, v_dp), pay.currency;
    end if;

    insert into public.payment_allocations (organization_id, business_id, payment_id, invoice_id, amount_from_payment,
                                            amount_applied, exchange_rate_id, rate_used, created_by)
    values (pay.organization_id, pay.business_id, pay.id, inv.id, v_amount, v_applied, r.id, v_used, auth.uid());
    v_count := v_count + 1;
  end loop;
  return v_count;
end $$;

-- ───────────────────────── acceso

alter table public.payment_methods     enable row level security;
alter table public.payments            enable row level security;
alter table public.payment_allocations enable row level security;

create policy read_payment_methods on public.payment_methods for select to authenticated
  using (business_id in (select private.business_ids('business.read')));
create policy read_payments on public.payments for select to authenticated
  using (business_id in (select private.business_ids('payments.read')));
create policy read_payment_allocations on public.payment_allocations for select to authenticated
  using (business_id in (select private.business_ids('payments.read')));

revoke all on public.payment_methods, public.payments, public.payment_allocations from anon, authenticated;
grant select on public.payment_methods, public.payments, public.payment_allocations to authenticated;

-- ───────────────────────── facturas: lectura con cobros y anulación (reemplazan las de la Fase 3)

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
    'overdue', i.status = 'issued' and v_balance > 0 and i.due_date < private.today(i.organization_id),
    'notes', i.notes, 'terms', i.terms, 'internal_notes', i.internal_notes,
    'created_at', i.created_at, 'issued_at', i.issued_at, 'voided_at', i.voided_at, 'void_reason', i.void_reason,
    'items', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'end_client_id', it.end_client_id, 'end_client_name', e.name, 'service_id', it.service_id,
        'item_type', it.item_type, 'description', it.description,
        'quantity', trim_scale(it.quantity)::text, 'unit_price', round(it.unit_price, d)::text,
        'line_discount', round(it.line_discount, d)::text, 'drive_url', it.drive_url, 'notes', it.notes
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

create or replace function public.void_invoice(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  i        public.invoices;
  v_reason text := private.txt(p, 'reason');
  v_key    uuid := private.txt(p, 'idempotency_key')::uuid;
  v_prev   jsonb;
begin
  perform private.require_session();
  select * into i from public.invoices where id = private.txt(p, 'invoice_id')::uuid for update;
  if i.id is null or not private.has_permission(i.business_id, 'invoices.void') then
    raise exception 'Esa factura no existe o no tienes permiso para anularla' using errcode = '42501';
  end if;
  v_prev := private.idem_begin(v_key, 'void_invoice', p);
  if v_prev is not null then return v_prev; end if;
  if i.status <> 'issued' then raise exception 'Solo se anula una factura emitida'; end if;
  if private.invoice_applied(i.id) > 0 then
    raise exception 'Esta factura tiene cobros aplicados: revierte las asignaciones antes de anularla';
  end if;
  if v_reason is null or length(v_reason) < 3 then raise exception 'Escribe el motivo de la anulación'; end if;
  if length(v_reason) > 500 then raise exception 'El motivo admite hasta 500 caracteres'; end if;

  perform set_config('app.audit_action', 'void', true);
  perform set_config('app.audit_reason', v_reason, true);
  update public.invoices set status = 'void', voided_at = now(), voided_by = auth.uid(), void_reason = v_reason
  where id = i.id;
  perform set_config('app.audit_action', '', true);
  perform set_config('app.audit_reason', '', true);

  return private.idem_end(v_key, jsonb_build_object('id', i.id, 'number', i.invoice_number));
end $$;

create function public.get_invoice_balance(p_id uuid) returns jsonb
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
    'overdue', i.status = 'issued' and v_balance > 0 and i.due_date < private.today(i.organization_id),
    'last_payment_date', (select max(pay.payment_date) from public.payment_allocations a
                          join public.payments pay on pay.id = a.payment_id
                          where a.invoice_id = i.id and a.status = 'active'));
end $$;

-- ───────────────────────── lectura de cobros

-- Lo que necesita el formulario de cobro de un negocio, en una sola llamada.
create function public.get_payment_options(p_business uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare b public.businesses;
begin
  perform private.require_session();
  if p_business is null or not (private.has_permission(p_business, 'payments.record')
                                or private.has_permission(p_business, 'payments.allocate')) then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'payments.record';
  end if;
  select * into b from public.businesses where id = p_business;
  return jsonb_build_object(
    'business', jsonb_build_object('id', b.id, 'name', b.name, 'slug', b.slug, 'base_currency', b.base_currency,
                                   'organization_id', b.organization_id, 'active', b.active),
    'today', private.today(b.organization_id),
    'currencies', (select coalesce(jsonb_agg(jsonb_build_object('code', c.code, 'name', c.name, 'symbol', c.symbol,
                                                                'decimals', c.decimal_places) order by c.sort_order), '[]'::jsonb)
                   from public.currencies c where c.active),
    'methods', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'kind', m.kind)
                                          order by m.sort_order, m.name), '[]'::jsonb)
                from public.payment_methods m where m.business_id = b.id and m.active),
    'clients', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'client_type', c.client_type)
                                          order by lower(c.name)), '[]'::jsonb)
                from public.business_clients bc join public.clients c on c.id = bc.client_id
                where bc.business_id = b.id and c.status = 'active'),
    -- La última tasa de cada par de la organización: el formulario la propone, pero la persona la elige.
    'rates', case when private.has_permission(b.id, 'fx.read') then (
      select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'base', r.base, 'quote', r.quote,
                                                   'rate', trim_scale(r.rate)::text, 'effective_date', r.effective_date,
                                                   'source', r.source) order by r.base, r.quote), '[]'::jsonb)
      from (select distinct on (x.base, x.quote) x.* from public.exchange_rates x
            where x.organization_id = b.organization_id
            order by x.base, x.quote, x.effective_date desc, x.created_at desc) r) else '[]'::jsonb end,
    'can', jsonb_build_object('allocate', private.has_permission(b.id, 'payments.allocate'),
                              'manual_rate', private.has_permission(b.id, 'fx.override')));
end $$;

-- Facturas emitidas con saldo de un cliente en un negocio (para repartir un cobro).
create function public.list_open_invoices(p jsonb) returns jsonb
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
      'balance', round(x.total - x.paid, x.d)::text, 'overdue', x.due_date < v_today
    ) order by x.due_date, x.issue_date, x.sequence_number), '[]'::jsonb)
    from (select i.*, cur.decimal_places as d, private.invoice_applied(i.id) as paid
          from public.invoices i join public.currencies cur on cur.code = i.currency
          where i.business_id = v_bus and i.client_id = v_client and i.status = 'issued') x
    where x.total - x.paid > 0);
end $$;

-- Lista paginada de cobros. «unallocated» = confirmados con algo sin asignar (Conciliación).
create function public.list_payments(p jsonb) returns jsonb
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
    where pay.business_id = any (v_ids)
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
    select f.*, row_number() over (order by f.payment_date desc, f.created_at desc, f.id) as ord from filtered f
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

create function public.get_payment(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare pay public.payments; d int; v_alloc numeric;
begin
  perform private.require_session();
  select * into pay from public.payments where id = p_id;
  if pay.id is null or not private.has_permission(pay.business_id, 'payments.read') then
    raise exception 'Ese cobro no existe o no tienes acceso' using errcode = '42501';
  end if;
  select decimal_places into d from public.currencies where code = pay.currency;
  v_alloc := private.payment_allocated(pay.id);
  return jsonb_build_object(
    'id', pay.id, 'organization_id', pay.organization_id, 'business_id', pay.business_id,
    'client_id', pay.client_id, 'client_name', (select name from public.clients where id = pay.client_id),
    'amount', round(pay.amount, d)::text, 'currency', pay.currency, 'decimals', d,
    'allocated', round(v_alloc, d)::text,
    'unallocated', round(case when pay.status = 'confirmed' then pay.amount - v_alloc else 0 end, d)::text,
    'payment_date', pay.payment_date, 'method_id', pay.method_id,
    'method_name', (select name from public.payment_methods where id = pay.method_id),
    'reference', pay.reference, 'notes', pay.notes, 'has_receipt', pay.receipt_path is not null,
    'status', pay.status, 'created_at', pay.created_at, 'voided_at', pay.voided_at, 'void_reason', pay.void_reason,
    'allocations', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', a.id, 'invoice_id', a.invoice_id, 'invoice_number', i.invoice_number, 'invoice_currency', i.currency,
        'invoice_status', i.status,
        'amount_from_payment', round(a.amount_from_payment, d)::text,
        'amount_applied', round(a.amount_applied, ic.decimal_places)::text,
        'rate_used', case when a.rate_used is null then null else trim_scale(a.rate_used)::text end,
        'rate', case when r.id is null then null else jsonb_build_object(
                  'base', r.base, 'quote', r.quote, 'rate', trim_scale(r.rate)::text, 'effective_date', r.effective_date) end,
        'status', a.status, 'created_at', a.created_at, 'reversed_at', a.reversed_at, 'reverse_reason', a.reverse_reason
      ) order by a.created_at, i.sequence_number), '[]'::jsonb)
      from public.payment_allocations a
      join public.invoices i on i.id = a.invoice_id
      join public.currencies ic on ic.code = i.currency
      left join public.exchange_rates r on r.id = a.exchange_rate_id
      where a.payment_id = pay.id),
    'can', jsonb_build_object(
      'allocate', pay.status = 'confirmed' and pay.amount > v_alloc
                  and private.has_permission(pay.business_id, 'payments.allocate'),
      'reverse', pay.status = 'confirmed' and private.has_permission(pay.business_id, 'payments.reverse_allocation'),
      'void', pay.status = 'confirmed' and private.has_permission(pay.business_id, 'payments.void')));
end $$;

-- ───────────────────────── escritura de cobros (D-021: todas idempotentes)

create function public.record_payment(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  pay    public.payments;
  b      public.businesses;
  v_key  uuid := private.txt(p, 'idempotency_key')::uuid;
  v_prev jsonb;
  v_d    int;
  v_n    int;
begin
  perform private.require_session();
  pay.business_id := private.txt(p, 'business_id')::uuid;
  perform private.require_permission(pay.business_id, 'payments.record');
  if v_key is null then raise exception 'Recarga el formulario e inténtalo de nuevo'; end if;
  v_prev := private.idem_begin(v_key, 'record_payment', p);
  if v_prev is not null then return v_prev; end if;

  select * into b from public.businesses where id = pay.business_id;
  if not b.active then raise exception 'El negocio está inactivo: no se pueden registrar cobros'; end if;
  pay.id := gen_random_uuid();
  pay.organization_id := b.organization_id;
  pay.client_id := private.txt(p, 'client_id')::uuid;
  if pay.client_id is null or not exists (select 1 from public.business_clients
                                          where business_id = b.id and client_id = pay.client_id) then
    raise exception 'Elige un cliente de este negocio';
  end if;
  pay.currency := upper(coalesce(private.txt(p, 'currency'), b.base_currency));
  select decimal_places into v_d from public.currencies where code = pay.currency and active;
  if v_d is null then raise exception 'La moneda no está activa'; end if;
  pay.amount := private.decimal_input(p, 'amount', v_d, 'El importe');
  if pay.amount is null or pay.amount <= 0 then raise exception 'El importe tiene que ser mayor que cero'; end if;
  pay.payment_date := private.date_input(p, 'payment_date', 'La fecha del cobro');
  if pay.payment_date is null then raise exception 'Indica la fecha en que se recibió el cobro'; end if;
  if pay.payment_date > private.today(b.organization_id) then
    raise exception 'La fecha del cobro no puede ser futura';
  end if;
  pay.method_id := private.txt(p, 'method_id')::uuid;
  if pay.method_id is not null and not exists (select 1 from public.payment_methods
                                               where id = pay.method_id and business_id = b.id and active) then
    raise exception 'El método de cobro no es de este negocio';
  end if;
  pay.reference := left(private.txt(p, 'reference'), 120);
  pay.notes := private.txt(p, 'notes');
  if length(coalesce(pay.notes, '')) > 2000 then raise exception 'Las notas admiten hasta 2000 caracteres'; end if;
  pay.receipt_path := private.receipt_path_input(p, b.id, 'payments');

  insert into public.payments (id, organization_id, business_id, client_id, amount, currency, payment_date, method_id,
                               reference, notes, receipt_path, idempotency_key, created_by)
  values (pay.id, pay.organization_id, pay.business_id, pay.client_id, pay.amount, pay.currency, pay.payment_date,
          pay.method_id, pay.reference, pay.notes, pay.receipt_path, v_key, auth.uid());
  select * into pay from public.payments where id = pay.id for update;

  v_n := private.apply_allocations(pay, p->'allocations');
  return private.idem_end(v_key, jsonb_build_object('id', pay.id, 'allocations', v_n));
end $$;

create function public.allocate_payment(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  pay    public.payments;
  v_key  uuid := private.txt(p, 'idempotency_key')::uuid;
  v_prev jsonb;
  v_n    int;
begin
  perform private.require_session();
  select * into pay from public.payments where id = private.txt(p, 'payment_id')::uuid for update;
  if pay.id is null or not private.has_permission(pay.business_id, 'payments.allocate') then
    raise exception 'Ese cobro no existe o no tienes permiso para asignarlo' using errcode = '42501';
  end if;
  v_prev := private.idem_begin(v_key, 'allocate_payment', p);
  if v_prev is not null then return v_prev; end if;
  if pay.status <> 'confirmed' then raise exception 'Este cobro está anulado'; end if;
  if jsonb_typeof(p->'allocations') is distinct from 'array' or jsonb_array_length(p->'allocations') = 0 then
    raise exception 'Elige al menos una factura';
  end if;
  v_n := private.apply_allocations(pay, p->'allocations');
  return private.idem_end(v_key, jsonb_build_object('id', pay.id, 'allocations', v_n));
end $$;

create function public.reverse_allocation(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a        public.payment_allocations;
  pay      public.payments;
  v_reason text := private.txt(p, 'reason');
  v_key    uuid := private.txt(p, 'idempotency_key')::uuid;
  v_prev   jsonb;
begin
  perform private.require_session();
  select * into a from public.payment_allocations where id = private.txt(p, 'allocation_id')::uuid;
  if a.id is null or not private.has_permission(a.business_id, 'payments.reverse_allocation') then
    raise exception 'Esa asignación no existe o no tienes permiso para revertirla' using errcode = '42501';
  end if;
  -- Mismo orden que el resto: primero el cobro, después la asignación.
  select * into pay from public.payments where id = a.payment_id for update;
  select * into a from public.payment_allocations where id = a.id for update;
  v_prev := private.idem_begin(v_key, 'reverse_allocation', p);
  if v_prev is not null then return v_prev; end if;
  if a.status <> 'active' then raise exception 'Esta asignación ya está revertida'; end if;
  if v_reason is null or length(v_reason) < 3 then raise exception 'Escribe el motivo de la reversión'; end if;
  if length(v_reason) > 500 then raise exception 'El motivo admite hasta 500 caracteres'; end if;

  perform set_config('app.audit_action', 'reverse', true);
  perform set_config('app.audit_reason', v_reason, true);
  update public.payment_allocations set status = 'reversed', reversed_at = now(), reversed_by = auth.uid(),
    reverse_reason = v_reason where id = a.id;
  perform set_config('app.audit_action', '', true);
  perform set_config('app.audit_reason', '', true);
  return private.idem_end(v_key, jsonb_build_object('id', a.id, 'payment_id', a.payment_id, 'invoice_id', a.invoice_id));
end $$;

-- X12: revierte todas sus asignaciones (los saldos vuelven a su valor) y anula el cobro.
create function public.void_payment(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  pay      public.payments;
  v_reason text := private.txt(p, 'reason');
  v_key    uuid := private.txt(p, 'idempotency_key')::uuid;
  v_prev   jsonb;
  v_n      int;
begin
  perform private.require_session();
  select * into pay from public.payments where id = private.txt(p, 'payment_id')::uuid for update;
  if pay.id is null or not private.has_permission(pay.business_id, 'payments.void') then
    raise exception 'Ese cobro no existe o no tienes permiso para anularlo' using errcode = '42501';
  end if;
  v_prev := private.idem_begin(v_key, 'void_payment', p);
  if v_prev is not null then return v_prev; end if;
  if pay.status <> 'confirmed' then raise exception 'Este cobro ya está anulado'; end if;
  if v_reason is null or length(v_reason) < 3 then raise exception 'Escribe el motivo de la anulación'; end if;
  if length(v_reason) > 500 then raise exception 'El motivo admite hasta 500 caracteres'; end if;

  perform 1 from public.payment_allocations where payment_id = pay.id and status = 'active' order by id for update;
  perform set_config('app.audit_action', 'reverse', true);
  perform set_config('app.audit_reason', 'Anulación del cobro: ' || v_reason, true);
  update public.payment_allocations set status = 'reversed', reversed_at = now(), reversed_by = auth.uid(),
    reverse_reason = 'Anulación del cobro: ' || v_reason
  where payment_id = pay.id and status = 'active';
  get diagnostics v_n = row_count;

  perform set_config('app.audit_action', 'void', true);
  perform set_config('app.audit_reason', v_reason, true);
  update public.payments set status = 'void', voided_at = now(), voided_by = auth.uid(), void_reason = v_reason
  where id = pay.id;
  perform set_config('app.audit_action', '', true);
  perform set_config('app.audit_reason', '', true);
  return private.idem_end(v_key, jsonb_build_object('id', pay.id, 'reversed', v_n));
end $$;

-- Métodos de cobro de un negocio (Ajustes del negocio).
create function public.save_payment_method(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare m public.payment_methods; v_new boolean := private.txt(p, 'id') is null;
begin
  perform private.require_session();
  if v_new then
    m.business_id := private.txt(p, 'business_id')::uuid;
    perform private.require_permission(m.business_id, 'business.settings');
    select organization_id into m.organization_id from public.businesses where id = m.business_id;
    m.id := gen_random_uuid(); m.kind := 'other'; m.active := true;
    m.sort_order := coalesce((select max(sort_order) from public.payment_methods where business_id = m.business_id), 0) + 1;
  else
    select * into m from public.payment_methods where id = private.txt(p, 'id')::uuid for update;
    if m.id is null then raise exception 'Ese método no existe o no tienes permiso' using errcode = '42501'; end if;
    perform private.require_permission(m.business_id, 'business.settings');
  end if;
  if p ? 'name'   then m.name := regexp_replace(private.txt(p, 'name'), '\s+', ' ', 'g'); end if;
  if p ? 'kind'   then m.kind := coalesce(private.txt(p, 'kind'), m.kind); end if;
  if p ? 'active' then m.active := coalesce((p->>'active')::boolean, m.active); end if;
  if m.name is null then raise exception 'Falta el nombre del método'; end if;
  if length(m.name) > 80 then raise exception 'El nombre admite hasta 80 caracteres'; end if;
  if m.kind not in ('bank_transfer', 'cash', 'paypal', 'binance', 'card', 'other') then
    raise exception 'El tipo de método no es válido';
  end if;
  if exists (select 1 from public.payment_methods where business_id = m.business_id
             and lower(btrim(name)) = lower(btrim(m.name)) and id <> m.id) then
    raise exception 'Ya existe un método llamado "%" en este negocio', m.name;
  end if;
  if v_new then
    insert into public.payment_methods (id, organization_id, business_id, name, kind, active, sort_order, created_by)
    values (m.id, m.organization_id, m.business_id, m.name, m.kind, m.active, m.sort_order, auth.uid());
  else
    update public.payment_methods set name = m.name, kind = m.kind, active = m.active where id = m.id;
  end if;
  return jsonb_build_object('id', m.id);
end $$;

-- ───────────────────────── permisos de ejecución

revoke execute on function
  private.guard_payment(), private.guard_allocation(), private.check_allocation(), private.guard_invoice_void(),
  private.seed_payment_methods(uuid), private.on_business_created_methods(),
  private.invoice_applied(uuid), private.payment_allocated(uuid), private.receipt_path_input(jsonb, uuid, text),
  private.apply_allocations(public.payments, jsonb),
  public.get_invoice(uuid), public.void_invoice(jsonb), public.get_invoice_balance(uuid),
  public.get_payment_options(uuid), public.list_open_invoices(jsonb), public.list_payments(jsonb),
  public.get_payment(uuid), public.record_payment(jsonb), public.allocate_payment(jsonb),
  public.reverse_allocation(jsonb), public.void_payment(jsonb), public.save_payment_method(jsonb)
from public, anon, authenticated;

grant execute on function
  public.get_invoice(uuid), public.void_invoice(jsonb), public.get_invoice_balance(uuid),
  public.get_payment_options(uuid), public.list_open_invoices(jsonb), public.list_payments(jsonb),
  public.get_payment(uuid), public.record_payment(jsonb), public.allocate_payment(jsonb),
  public.reverse_allocation(jsonb), public.void_payment(jsonb), public.save_payment_method(jsonb)
to authenticated;

-- ───────────────────────── comprobantes (bucket privado receipts)

-- El primer segmento de la ruta es el negocio y el segundo la carpeta: payments (cobros) o expenses (gastos).
-- Se lee y se sube según el permiso en ese negocio. No hay políticas de update ni delete: un comprobante no se cambia.
create function private.receipt_allowed(p_name text, p_write boolean) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare v_parts text[] := string_to_array(p_name, '/'); v_bus uuid;
begin
  if cardinality(v_parts) <> 3
     or v_parts[1] !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  v_bus := v_parts[1]::uuid;
  return case v_parts[2]
    when 'payments' then private.has_permission(v_bus, case when p_write then 'payments.record' else 'payments.read' end)
    when 'expenses' then private.has_permission(v_bus, case when p_write then 'expenses.write' else 'expenses.read' end)
    else false end;
end $$;
revoke execute on function private.receipt_allowed(text, boolean) from public, anon, authenticated;
grant execute on function private.receipt_allowed(text, boolean) to authenticated;

do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('receipts', 'receipts', false, 5242880, array['application/pdf', 'image/png', 'image/jpeg', 'image/webp'])
    on conflict (id) do nothing;
    execute $p$create policy receipts_read on storage.objects for select to authenticated
      using (bucket_id = 'receipts' and private.receipt_allowed(name, false))$p$;
    execute $p$create policy receipts_insert on storage.objects for insert to authenticated
      with check (bucket_id = 'receipts' and private.receipt_allowed(name, true))$p$;
  end if;
end $$;
