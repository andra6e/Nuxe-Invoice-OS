-- Sistema Financiero 2027 · Fase 3 · Facturación
-- Facturas, líneas, impuestos, numeración, snapshots, documentos y enlaces públicos.
-- Los importes solo los calculan las funciones (D-003, D-007); una factura emitida no cambia (D-011).

-- ───────────────────────── tablas

create table public.tax_rates (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id     uuid not null,
  name            text not null check (length(btrim(name)) between 1 and 60),
  rate            numeric(7,4) not null check (rate >= 0 and rate <= 100),  -- porcentaje
  active          boolean not null default true,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (business_id, id),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict
);
create unique index tax_rates_name_unique on public.tax_rates (business_id, lower(btrim(name)));

create table public.invoices (
  id                   uuid primary key default gen_random_uuid(),
  organization_id      uuid not null,
  business_id          uuid not null,
  client_id            uuid not null,
  invoice_number       text,
  sequence_number      int check (sequence_number > 0),
  status               text not null default 'draft' check (status in ('draft', 'issued', 'void')),
  currency             char(3) not null references public.currencies(code),
  issue_date           date,
  due_date             date,
  service_period_start date,
  service_period_end   date,
  invoice_discount     numeric(18,4) not null default 0 check (invoice_discount >= 0),
  subtotal             numeric(18,4) not null default 0 check (subtotal >= 0),
  discount_total       numeric(18,4) not null default 0 check (discount_total >= 0),  -- líneas + factura (informativo)
  tax_total            numeric(18,4) not null default 0 check (tax_total >= 0),
  total                numeric(18,4) not null default 0 check (total >= 0),
  notes                text check (length(notes) <= 4000),
  terms                text check (length(terms) <= 4000),
  internal_notes       text check (length(internal_notes) <= 4000),  -- nunca sale en documentos ni enlaces
  version              int not null default 1,  -- detecta ediciones simultáneas del borrador
  current_snapshot_id  uuid,
  issued_at            timestamptz,
  issued_by            uuid references auth.users(id) on delete set null,
  voided_at            timestamptz,
  voided_by            uuid references auth.users(id) on delete set null,
  void_reason          text,
  created_by           uuid references auth.users(id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, invoice_number),
  unique (business_id, sequence_number),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict,
  foreign key (organization_id, client_id) references public.clients (organization_id, id) on delete restrict,
  check (due_date is null or issue_date is null or due_date >= issue_date),
  check ((service_period_start is null) = (service_period_end is null)),
  check (service_period_end >= service_period_start),
  check (status <> 'draft' or (invoice_number is null and sequence_number is null)),
  check (status = 'draft' or (invoice_number is not null and sequence_number is not null
                              and issue_date is not null and due_date is not null and issued_at is not null)),
  check (status <> 'void' or (void_reason is not null and voided_at is not null))
);
create index invoices_list on public.invoices (business_id, status, issue_date desc);
create index invoices_client on public.invoices (client_id);

create table public.invoice_items (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id     uuid not null,
  invoice_id      uuid not null,
  end_client_id   uuid,
  service_id      uuid,
  service_name    text,  -- copia histórica: renombrar el servicio no cambia la factura
  unit            text,
  item_type       text not null default 'service' check (item_type in ('service', 'expense_reimbursement', 'other')),
  description     text not null check (length(btrim(description)) between 1 and 500),
  quantity        numeric(12,3) not null check (quantity > 0),
  unit_price      numeric(18,4) not null check (unit_price >= 0),
  line_discount   numeric(18,4) not null default 0 check (line_discount >= 0),
  line_total      numeric(18,4) not null check (line_total >= 0),
  drive_url       text check (drive_url ~ '^https://[^[:space:]<>"]+$' and length(drive_url) <= 2000),
  notes           text check (length(notes) <= 1000),
  sort_order      int not null,
  unique (invoice_id, sort_order),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict,
  foreign key (business_id, invoice_id) references public.invoices (business_id, id) on delete cascade,
  foreign key (organization_id, end_client_id) references public.clients (organization_id, id) on delete restrict,
  foreign key (business_id, service_id) references public.services (business_id, id) on delete restrict
);
create index invoice_items_invoice on public.invoice_items (business_id, invoice_id);
create index invoice_items_end_client on public.invoice_items (end_client_id) where end_client_id is not null;

create table public.invoice_taxes (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id     uuid not null,
  invoice_id      uuid not null,
  tax_rate_id     uuid not null,
  name_snapshot   text not null,
  rate_snapshot   numeric(7,4) not null,
  base_amount     numeric(18,4) not null,
  amount          numeric(18,4) not null check (amount >= 0),
  unique (invoice_id, tax_rate_id),
  foreign key (business_id, invoice_id) references public.invoices (business_id, id) on delete cascade,
  foreign key (business_id, tax_rate_id) references public.tax_rates (business_id, id) on delete restrict
);

create table public.invoice_sequences (
  business_id     uuid primary key,
  organization_id uuid not null,
  next_number     int not null default 1 check (next_number >= 1),
  updated_at      timestamptz not null default now(),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict
);

create table public.invoice_snapshots (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id     uuid not null,
  invoice_id      uuid not null,
  version         int not null,
  payload         jsonb not null,
  content_sha256  bytea not null,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  unique (invoice_id, version),
  foreign key (business_id, invoice_id) references public.invoices (business_id, id) on delete restrict
);
alter table public.invoices
  add constraint invoices_snapshot_fk foreign key (current_snapshot_id) references public.invoice_snapshots (id);

create table public.document_versions (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id     uuid not null,
  invoice_id      uuid not null,
  snapshot_id     uuid not null references public.invoice_snapshots (id) on delete restrict,
  kind            text not null check (kind in ('pdf', 'png')),
  storage_path    text not null,
  sha256          bytea not null,
  size_bytes      int not null check (size_bytes > 0),
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  unique (snapshot_id, kind),
  foreign key (business_id, invoice_id) references public.invoices (business_id, id) on delete restrict
);

create table public.public_invoice_links (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null,
  business_id      uuid not null,
  invoice_id       uuid not null,
  token_hash       bytea not null unique,  -- solo el SHA-256: el token no se guarda (D-018)
  expires_at       timestamptz not null,
  revoked_at       timestamptz,
  revoked_by       uuid references auth.users(id) on delete set null,
  last_accessed_at timestamptz,
  access_count     int not null default 0,
  created_by       uuid references auth.users(id) on delete set null,
  created_at       timestamptz not null default now(),
  foreign key (business_id, invoice_id) references public.invoices (business_id, id) on delete restrict
);
create index public_invoice_links_invoice on public.public_invoice_links (invoice_id);

-- ───────────────────────── protecciones (valen también para quien se salte las funciones)

-- Borrador: libre. Emitida: solo puede anularse (o enlazar su primer snapshot). Anulada: nada.
create function private.guard_invoice() returns trigger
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
  if old.status = 'issued' and new.status = 'void'
     and (to_jsonb(new) - array['status', 'voided_at', 'voided_by', 'void_reason', 'updated_at'])
       = (to_jsonb(old) - array['status', 'voided_at', 'voided_by', 'void_reason', 'updated_at']) then
    return new;
  end if;
  if old.current_snapshot_id is null and new.current_snapshot_id is not null
     and (to_jsonb(new) - array['current_snapshot_id', 'updated_at'])
       = (to_jsonb(old) - array['current_snapshot_id', 'updated_at']) then
    return new;
  end if;
  raise exception 'Una factura emitida no se puede modificar';
end $$;
create trigger guard before update or delete on public.invoices
  for each row execute function private.guard_invoice();

create function private.guard_invoice_lines() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op <> 'INSERT' and exists (select 1 from public.invoices where id = old.invoice_id and status <> 'draft') then
    raise exception 'Las líneas de una factura emitida no se pueden modificar';
  end if;
  if tg_op <> 'DELETE' and exists (select 1 from public.invoices where id = new.invoice_id and status <> 'draft') then
    raise exception 'Las líneas de una factura emitida no se pueden modificar';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger guard before insert or update or delete on public.invoice_items
  for each row execute function private.guard_invoice_lines();
create trigger guard before insert or update or delete on public.invoice_taxes
  for each row execute function private.guard_invoice_lines();

create function private.reject_change() returns trigger
language plpgsql set search_path = ''
as $$ begin raise exception 'Este registro es histórico: no se modifica ni se elimina'; end $$;
create trigger immutable before update or delete on public.invoice_snapshots
  for each row execute function private.reject_change();
create trigger immutable before update or delete on public.document_versions
  for each row execute function private.reject_change();

-- Un cliente con facturas en un negocio no se puede desvincular de él (ni como cliente final).
create function private.guard_business_client() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.invoices where business_id = old.business_id and client_id = old.client_id)
     or exists (select 1 from public.invoice_items where business_id = old.business_id and end_client_id = old.client_id) then
    raise exception 'Este cliente tiene facturas en ese negocio: no se puede quitar de él';
  end if;
  return old;
end $$;
create trigger guard_invoiced before delete on public.business_clients
  for each row execute function private.guard_business_client();

-- ───────────────────────── mantenimiento y auditoría

create trigger touch before update on public.tax_rates         for each row execute function private.touch_updated_at();
create trigger touch before update on public.invoices          for each row execute function private.touch_updated_at();
create trigger touch before update on public.invoice_sequences for each row execute function private.touch_updated_at();

create trigger audit after insert or update or delete on public.tax_rates for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.invoices  for each row execute function private.audit_row();
-- Las visitas al enlace no se auditan una a una: quedan en access_count y last_accessed_at.
create trigger audit after insert or delete or update of revoked_at on public.public_invoice_links
  for each row execute function private.audit_row();

-- ───────────────────────── ayudantes

-- Cobrado aplicado a una factura. La Fase 4 lo reemplaza por la suma de asignaciones activas.
create function private.invoice_applied(p_invoice uuid) returns numeric
language sql stable set search_path = ''
as $$ select 0::numeric(18,4) $$;

-- Número decimal escrito por una persona: no negativo, con punto y sin más decimales de los admitidos.
create function private.decimal_input(p jsonb, k text, p_decimals int, p_label text) returns numeric
language plpgsql immutable set search_path = ''
as $$
declare v text := private.txt(p, k); n numeric;
begin
  if v is null then return null; end if;
  if v !~ '^\d{1,9}(\.\d{1,10})?$' then raise exception '% no es un número válido', p_label; end if;
  n := v::numeric;
  if n <> round(n, p_decimals) then
    raise exception '% admite como máximo % decimales', p_label, p_decimals;
  end if;
  return n;
end $$;

create function private.date_input(p jsonb, k text, p_label text) returns date
language plpgsql stable set search_path = ''
as $$
declare v text := private.txt(p, k);
begin
  if v is null then return null; end if;
  if v !~ '^\d{4}-\d{2}-\d{2}$' or left(v, 4)::int not between 2000 and 2100 then
    raise exception '% no es una fecha válida', p_label;
  end if;
  return v::date;
exception when datetime_field_overflow or invalid_datetime_format then
  raise exception '% no es una fecha válida', p_label;
end $$;

-- El documento de una factura: la misma forma para la vista previa, el snapshot, el PDF y el enlace.
-- No incluye notas internas ni identificadores.
create function private.invoice_document(i public.invoices) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'schema', 1,
    'number', i.invoice_number,
    'currency', i.currency,
    'decimals', cur.decimal_places,
    'issue_date', i.issue_date,
    'due_date', i.due_date,
    'service_period_start', i.service_period_start,
    'service_period_end', i.service_period_end,
    'business', jsonb_build_object(
      'name', b.name, 'legal_name', b.legal_name, 'tax_id', b.tax_id, 'address', b.address,
      'email', b.email, 'phone', b.phone, 'accent', b.accent, 'payment_instructions', b.payment_instructions),
    'client', jsonb_build_object(
      'name', c.name, 'email', c.email, 'phone', c.phone, 'address', c.address, 'tax_id', c.tax_id, 'country', c.country),
    'items', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'item_type', it.item_type, 'service_name', it.service_name, 'unit', it.unit, 'description', it.description,
        'quantity', trim_scale(it.quantity)::text,
        'unit_price', round(it.unit_price, cur.decimal_places)::text,
        'line_discount', round(it.line_discount, cur.decimal_places)::text,
        'line_total', round(it.line_total, cur.decimal_places)::text,
        'drive_url', it.drive_url, 'notes', it.notes, 'end_client_name', e.name
      ) order by it.sort_order), '[]'::jsonb)
      from public.invoice_items it left join public.clients e on e.id = it.end_client_id
      where it.invoice_id = i.id),
    'taxes', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', t.name_snapshot, 'rate', trim_scale(t.rate_snapshot)::text,
        'base_amount', round(t.base_amount, cur.decimal_places)::text,
        'amount', round(t.amount, cur.decimal_places)::text
      ) order by t.name_snapshot), '[]'::jsonb)
      from public.invoice_taxes t where t.invoice_id = i.id),
    'subtotal', round(i.subtotal, cur.decimal_places)::text,
    'invoice_discount', round(i.invoice_discount, cur.decimal_places)::text,
    'tax_total', round(i.tax_total, cur.decimal_places)::text,
    'total', round(i.total, cur.decimal_places)::text,
    'notes', i.notes,
    'terms', i.terms)
  from public.businesses b, public.clients c, public.currencies cur
  where b.id = i.business_id and c.id = i.client_id and cur.code = i.currency
$$;

-- ───────────────────────── acceso

alter table public.tax_rates            enable row level security;
alter table public.invoices             enable row level security;
alter table public.invoice_items        enable row level security;
alter table public.invoice_taxes        enable row level security;
alter table public.invoice_sequences    enable row level security;
alter table public.invoice_snapshots    enable row level security;
alter table public.document_versions    enable row level security;
alter table public.public_invoice_links enable row level security;

-- Team Member no tiene invoices.read_amounts: no lee ninguna de estas filas (usa list_deliverables).
create policy read_tax_rates on public.tax_rates for select to authenticated
  using (business_id in (select private.business_ids('invoices.read_amounts'))
         or business_id in (select private.business_ids('business.settings')));
create policy read_invoices on public.invoices for select to authenticated
  using (business_id in (select private.business_ids('invoices.read_amounts')));
create policy read_invoice_items on public.invoice_items for select to authenticated
  using (business_id in (select private.business_ids('invoices.read_amounts')));
create policy read_invoice_taxes on public.invoice_taxes for select to authenticated
  using (business_id in (select private.business_ids('invoices.read_amounts')));
create policy read_invoice_sequences on public.invoice_sequences for select to authenticated
  using (business_id in (select private.business_ids('invoices.read')));
create policy read_invoice_snapshots on public.invoice_snapshots for select to authenticated
  using (business_id in (select private.business_ids('invoices.read_amounts')));
create policy read_document_versions on public.document_versions for select to authenticated
  using (business_id in (select private.business_ids('invoices.read_amounts')));
create policy read_public_links on public.public_invoice_links for select to authenticated
  using (business_id in (select private.business_ids('invoices.share_public')));

revoke all on public.tax_rates, public.invoices, public.invoice_items, public.invoice_taxes, public.invoice_sequences,
  public.invoice_snapshots, public.document_versions, public.public_invoice_links
  from public, anon, authenticated;
grant select on public.tax_rates, public.invoices, public.invoice_items, public.invoice_taxes, public.invoice_sequences,
  public.invoice_snapshots, public.document_versions to authenticated;
grant select (id, organization_id, business_id, invoice_id, expires_at, revoked_at, revoked_by, last_accessed_at,
              access_count, created_by, created_at) on public.public_invoice_links to authenticated;

-- ───────────────────────── lectura de una factura

create function public.get_invoice(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  i public.invoices; d int; v_paid numeric; v_balance numeric; v_share boolean;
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
    -- Emitida o anulada: el documento congelado. Borrador: se arma con los datos actuales.
    'document', coalesce((select s.payload from public.invoice_snapshots s where s.id = i.current_snapshot_id),
                         private.invoice_document(i)),
    'links', case when v_share then (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', l.id, 'created_at', l.created_at, 'expires_at', l.expires_at, 'revoked_at', l.revoked_at,
        'last_accessed_at', l.last_accessed_at, 'access_count', l.access_count,
        'active', i.status = 'issued' and l.revoked_at is null and l.expires_at > now()
      ) order by l.created_at desc), '[]'::jsonb)
      from public.public_invoice_links l where l.invoice_id = i.id) else '[]'::jsonb end,
    'can', jsonb_build_object(
      'edit', i.status = 'draft' and private.has_permission(i.business_id, 'invoices.write_draft'),
      'delete', i.status = 'draft' and private.has_permission(i.business_id, 'invoices.delete_draft'),
      'issue', i.status = 'draft' and private.has_permission(i.business_id, 'invoices.issue'),
      'void', i.status = 'issued' and private.has_permission(i.business_id, 'invoices.void'),
      'share', i.status = 'issued' and v_share,
      'download', private.has_permission(i.business_id, 'documents.download')));
end $$;

-- Lista paginada. «pending» = emitidas con saldo (incluye parciales y vencidas).
create function public.list_invoices(p jsonb) returns jsonb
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
    where i.business_id = any (v_ids)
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

-- Entregables sin un solo importe (D-029): lo único que ve el Team Member de las facturas.
create function public.list_deliverables(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_org   uuid := private.txt(p, 'organization_id')::uuid;
  v_bus   uuid := private.txt(p, 'business_id')::uuid;
  v_q     text := private.txt(p, 'q');
  v_size  int  := coalesce(private.txt(p, 'page_size')::int, 25);
  v_page  int  := greatest(coalesce(private.txt(p, 'page')::int, 1), 1);
  v_like  text;
  v_ids   uuid[];
  v_total int;
  v_items jsonb;
begin
  perform private.require_session();
  if v_size not in (10, 25, 50) then v_size := 25; end if;
  if v_q is not null then
    v_like := '%' || replace(replace(replace(left(v_q, 100), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  v_ids := array(select id from public.businesses
                 where organization_id = v_org and id in (select private.business_ids('invoices.read_deliverables')));
  if v_bus is not null then v_ids := array(select x from unnest(v_ids) x where x = v_bus); end if;
  if cardinality(v_ids) = 0 then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'invoices.read_deliverables';
  end if;

  with rows as (
    select it.id, it.business_id, i.invoice_number, i.status, i.service_period_start, i.service_period_end,
           c.name as client_name, e.name as end_client_name, it.service_name, it.description,
           trim_scale(it.quantity)::text as quantity, it.unit, it.drive_url,
           row_number() over (order by coalesce(i.service_period_start, i.issue_date, i.created_at::date) desc,
                                       i.created_at desc, it.sort_order, it.id) as ord
    from public.invoice_items it
    join public.invoices i on i.id = it.invoice_id
    join public.clients c on c.id = i.client_id
    left join public.clients e on e.id = it.end_client_id
    where it.business_id = any (v_ids) and i.status <> 'void' and it.item_type = 'service'
      and (v_like is null or c.name ilike v_like or e.name ilike v_like
           or it.description ilike v_like or it.service_name ilike v_like)
  )
  select count(*)::int,
         coalesce(jsonb_agg(to_jsonb(r) - 'ord' order by r.ord)
                    filter (where r.ord > (v_page - 1) * v_size and r.ord <= v_page * v_size), '[]'::jsonb)
  into v_total, v_items
  from rows r;

  return jsonb_build_object('items', v_items, 'total', v_total, 'page', v_page, 'page_size', v_size);
end $$;

-- Todo lo que necesita el editor de un negocio, en una sola llamada.
create function public.get_invoice_options(p_business uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare b public.businesses; v_next int;
begin
  perform private.require_permission(p_business, 'invoices.write_draft');
  select * into b from public.businesses where id = p_business;
  select next_number into v_next from public.invoice_sequences where business_id = p_business;
  v_next := coalesce(v_next, 1);

  return jsonb_build_object(
    'business', jsonb_build_object(
      'id', b.id, 'name', b.name, 'active', b.active, 'base_currency', b.base_currency,
      'default_due_days', b.default_due_days, 'default_terms', b.default_terms,
      'accent', b.accent, 'legal_name', b.legal_name, 'tax_id', b.tax_id, 'address', b.address,
      'email', b.email, 'phone', b.phone, 'payment_instructions', b.payment_instructions),
    'today', private.today(b.organization_id),
    'next_number', b.invoice_prefix || '-' || lpad(v_next::text, greatest(3, length(v_next::text)), '0'),
    'currencies', (
      select jsonb_agg(jsonb_build_object('code', code, 'name', name, 'decimals', decimal_places) order by sort_order)
      from public.currencies where active),
    'clients', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'name', c.name, 'client_type', c.client_type, 'status', c.status,
        'email', c.email, 'phone', c.phone, 'address', c.address, 'tax_id', c.tax_id, 'country', c.country,
        'end_clients', (
          select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'name', e.name) order by lower(e.name)), '[]'::jsonb)
          from public.agency_clients ac join public.clients e on e.id = ac.end_client_id
          where ac.agency_id = c.id and ac.status = 'active')
      ) order by lower(c.name)), '[]'::jsonb)
      from public.business_clients bc join public.clients c on c.id = bc.client_id
      where bc.business_id = p_business),
    'services', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', s.id, 'name', s.name, 'category', s.category, 'unit', s.unit, 'active', s.active,
        'default_price', s.default_price::text, 'currency', s.currency
      ) order by s.sort_order, lower(s.name)), '[]'::jsonb)
      from public.services s where s.business_id = p_business),
    'tax_rates', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id, 'name', t.name, 'rate', trim_scale(t.rate)::text, 'active', t.active) order by lower(t.name)), '[]'::jsonb)
      from public.tax_rates t where t.business_id = p_business));
end $$;

-- ───────────────────────── borradores

-- Guarda el borrador completo (cabecera, líneas e impuestos) y recalcula todos los importes.
-- Cualquier total que mande el navegador se ignora.
create function public.save_invoice_draft(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  i            public.invoices;
  b            public.businesses;
  v_new        boolean := private.txt(p, 'id') is null;
  v_key        uuid := private.txt(p, 'idempotency_key')::uuid;
  v_prev       jsonb;
  v_client     public.clients;
  d            int;
  item         jsonb;
  n            bigint;
  v_lines      jsonb := '[]'::jsonb;
  v_qty        numeric;
  v_price      numeric;
  v_disc       numeric;
  v_total_line numeric;
  v_sub        numeric := 0;
  v_line_disc  numeric := 0;
  v_taxable    numeric;
  v_tax        numeric := 0;
  v_taxes      jsonb := '[]'::jsonb;
  v_rate       public.tax_rates;
  v_rate_ids   uuid[];
  v_old_ends   uuid[] := '{}';
  v_old_rates  uuid[] := '{}';
  v_service    public.services;
  v_end        uuid;
  v_type       text;
  v_desc       text;
  v_url        text;
begin
  perform private.require_session();

  if v_new then
    perform private.require_permission(private.txt(p, 'business_id')::uuid, 'invoices.write_draft');
    select * into b from public.businesses where id = private.txt(p, 'business_id')::uuid;
    if not b.active then raise exception 'El negocio está inactivo: no se pueden crear facturas'; end if;
    v_prev := private.idem_begin(v_key, 'save_invoice_draft', p);
    if v_prev is not null then return v_prev; end if;
    i.id := gen_random_uuid(); i.organization_id := b.organization_id; i.business_id := b.id;
    i.status := 'draft'; i.version := 1; i.created_by := auth.uid(); i.created_at := now();
  else
    select * into i from public.invoices where id = private.txt(p, 'id')::uuid for update;
    if i.id is null or not private.has_permission(i.business_id, 'invoices.write_draft') then
      raise exception 'Esa factura no existe o no tienes permiso para editarla' using errcode = '42501';
    end if;
    if i.status <> 'draft' then
      raise exception 'Solo se editan borradores. Una factura emitida no cambia: se anula';
    end if;
    if private.txt(p, 'version') is distinct from i.version::text then
      raise exception 'Este borrador cambió desde que lo abriste. Recarga la página antes de guardar';
    end if;
    select * into b from public.businesses where id = i.business_id;
    v_old_ends := array(select end_client_id from public.invoice_items where invoice_id = i.id and end_client_id is not null);
    v_old_rates := array(select tax_rate_id from public.invoice_taxes where invoice_id = i.id);
    i.version := i.version + 1;
  end if;

  -- Cliente facturado
  select * into v_client from public.clients
   where id = private.txt(p, 'client_id')::uuid
     and exists (select 1 from public.business_clients bc
                 where bc.business_id = i.business_id and bc.client_id = public.clients.id);
  if v_client.id is null then raise exception 'Elige un cliente de este negocio'; end if;
  if v_client.status = 'archived' and v_client.id is distinct from i.client_id then
    raise exception 'El cliente está archivado. Reactívalo para facturarle';
  end if;
  i.client_id := v_client.id;

  i.currency := upper(coalesce(private.txt(p, 'currency'), b.base_currency));
  select decimal_places into d from public.currencies where code = i.currency and active;
  if d is null then raise exception 'La moneda no está activa'; end if;

  i.issue_date := private.date_input(p, 'issue_date', 'La fecha de emisión');
  i.due_date := private.date_input(p, 'due_date', 'El vencimiento');
  i.service_period_start := private.date_input(p, 'service_period_start', 'El inicio del período');
  i.service_period_end := private.date_input(p, 'service_period_end', 'El fin del período');
  if i.due_date < i.issue_date then raise exception 'El vencimiento no puede ser anterior a la emisión'; end if;
  if (i.service_period_start is null) <> (i.service_period_end is null) then
    raise exception 'El período de servicio necesita fecha de inicio y de fin';
  end if;
  if i.service_period_end < i.service_period_start then
    raise exception 'El período de servicio termina antes de empezar';
  end if;

  i.notes := private.txt(p, 'notes');
  i.terms := private.txt(p, 'terms');
  i.internal_notes := private.txt(p, 'internal_notes');
  if greatest(length(i.notes), length(i.terms), length(i.internal_notes)) > 4000 then
    raise exception 'Las notas y los términos admiten hasta 4000 caracteres';
  end if;

  -- Líneas
  if jsonb_typeof(p->'items') is distinct from 'array' then raise exception 'Faltan las líneas de la factura'; end if;
  if jsonb_array_length(p->'items') > 200 then raise exception 'Una factura admite hasta 200 líneas'; end if;

  for item, n in select value, ordinality from jsonb_array_elements(p->'items') with ordinality loop
    v_qty := private.decimal_input(item, 'quantity', 3, format('Línea %s: la cantidad', n));
    v_price := private.decimal_input(item, 'unit_price', d, format('Línea %s: el precio', n));
    v_disc := coalesce(private.decimal_input(item, 'line_discount', d, format('Línea %s: el descuento', n)), 0);
    if v_qty is null or v_qty <= 0 then raise exception 'Línea %: la cantidad tiene que ser mayor que cero', n; end if;
    if v_price is null then raise exception 'Línea %: falta el precio', n; end if;
    if v_disc > v_qty * v_price then raise exception 'Línea %: el descuento no puede superar el importe', n; end if;
    v_total_line := round(v_qty * v_price - v_disc, d);

    v_service := null;
    if private.txt(item, 'service_id') is not null then
      select * into v_service from public.services
       where id = private.txt(item, 'service_id')::uuid and business_id = i.business_id;
      if v_service.id is null then raise exception 'Línea %: ese servicio no es de este negocio', n; end if;
    end if;

    v_end := private.txt(item, 'end_client_id')::uuid;
    if v_end is not null and not exists (
         select 1 from public.agency_clients ac
         where ac.agency_id = i.client_id and ac.end_client_id = v_end
           and (ac.status = 'active' or v_end = any (v_old_ends))) then
      raise exception 'Línea %: ese cliente final no está vinculado a la agencia facturada', n;
    end if;

    v_type := coalesce(private.txt(item, 'item_type'), 'service');
    if v_type not in ('service', 'expense_reimbursement', 'other') then
      raise exception 'Línea %: el tipo no es válido', n;
    end if;
    v_desc := coalesce(private.txt(item, 'description'), v_service.name);
    if v_desc is null then raise exception 'Línea %: escribe una descripción', n; end if;
    if length(v_desc) > 500 then raise exception 'Línea %: la descripción admite hasta 500 caracteres', n; end if;
    if length(private.txt(item, 'notes')) > 1000 then raise exception 'Línea %: las notas admiten hasta 1000 caracteres', n; end if;
    v_url := private.txt(item, 'drive_url');
    if v_url is not null and (v_url !~ '^https://[^[:space:]<>"]+$' or length(v_url) > 2000) then
      raise exception 'Línea %: el enlace debe empezar por https:// y no llevar espacios', n;
    end if;

    v_sub := v_sub + v_total_line;
    v_line_disc := v_line_disc + v_disc;
    v_lines := v_lines || jsonb_build_object(
      'end_client_id', v_end, 'service_id', v_service.id, 'service_name', v_service.name, 'unit', v_service.unit,
      'item_type', v_type, 'description', v_desc, 'quantity', v_qty, 'unit_price', v_price, 'line_discount', v_disc,
      'line_total', v_total_line, 'drive_url', v_url, 'notes', private.txt(item, 'notes'), 'sort_order', n);
  end loop;

  i.invoice_discount := coalesce(private.decimal_input(p, 'invoice_discount', d, 'El descuento'), 0);
  if i.invoice_discount > v_sub then raise exception 'El descuento no puede superar el subtotal'; end if;
  v_taxable := v_sub - i.invoice_discount;

  -- Impuestos: cada tasa sobre la base, redondeada por separado.
  if p ? 'tax_rate_ids' and jsonb_typeof(p->'tax_rate_ids') <> 'array' then
    raise exception 'Los impuestos no son válidos';
  end if;
  v_rate_ids := array(select distinct x::uuid from jsonb_array_elements_text(coalesce(p->'tax_rate_ids', '[]'::jsonb)) x);
  if cardinality(v_rate_ids) > 5 then raise exception 'Una factura admite hasta 5 impuestos'; end if;
  for v_rate in select * from public.tax_rates where id = any (v_rate_ids) and business_id = i.business_id
                  and (active or id = any (v_old_rates)) loop
    v_taxes := v_taxes || jsonb_build_object(
      'tax_rate_id', v_rate.id, 'name_snapshot', v_rate.name, 'rate_snapshot', v_rate.rate,
      'base_amount', v_taxable, 'amount', round(v_taxable * v_rate.rate / 100, d));
    v_tax := v_tax + round(v_taxable * v_rate.rate / 100, d);
  end loop;
  if jsonb_array_length(v_taxes) <> cardinality(v_rate_ids) then
    raise exception 'Uno de los impuestos elegidos ya no está disponible';
  end if;

  i.subtotal := v_sub;
  i.discount_total := v_line_disc + i.invoice_discount;
  i.tax_total := v_tax;
  i.total := v_taxable + v_tax;
  i.updated_at := now();

  if v_new then
    insert into public.invoices select i.*;
  else
    delete from public.invoice_items where invoice_id = i.id;
    delete from public.invoice_taxes where invoice_id = i.id;
    update public.invoices set
      client_id = i.client_id, currency = i.currency, issue_date = i.issue_date, due_date = i.due_date,
      service_period_start = i.service_period_start, service_period_end = i.service_period_end,
      invoice_discount = i.invoice_discount, subtotal = i.subtotal, discount_total = i.discount_total,
      tax_total = i.tax_total, total = i.total, notes = i.notes, terms = i.terms,
      internal_notes = i.internal_notes, version = i.version
    where id = i.id;
  end if;

  insert into public.invoice_items (organization_id, business_id, invoice_id, end_client_id, service_id, service_name,
    unit, item_type, description, quantity, unit_price, line_discount, line_total, drive_url, notes, sort_order)
  select i.organization_id, i.business_id, i.id, x.end_client_id, x.service_id, x.service_name,
    x.unit, x.item_type, x.description, x.quantity, x.unit_price, x.line_discount, x.line_total, x.drive_url, x.notes, x.sort_order
  from jsonb_to_recordset(v_lines) as x(end_client_id uuid, service_id uuid, service_name text, unit text, item_type text,
    description text, quantity numeric, unit_price numeric, line_discount numeric, line_total numeric, drive_url text,
    notes text, sort_order int);

  insert into public.invoice_taxes (organization_id, business_id, invoice_id, tax_rate_id, name_snapshot, rate_snapshot,
    base_amount, amount)
  select i.organization_id, i.business_id, i.id, x.tax_rate_id, x.name_snapshot, x.rate_snapshot, x.base_amount, x.amount
  from jsonb_to_recordset(v_taxes) as x(tax_rate_id uuid, name_snapshot text, rate_snapshot numeric,
    base_amount numeric, amount numeric);

  return private.idem_end(case when v_new then v_key end,
    jsonb_build_object('id', i.id, 'version', i.version, 'status', i.status,
                       'total', round(i.total, d)::text, 'currency', i.currency));
end $$;

create function public.delete_invoice_draft(p_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare i public.invoices;
begin
  perform private.require_session();
  select * into i from public.invoices where id = p_id for update;
  if i.id is null or not private.has_permission(i.business_id, 'invoices.delete_draft') then
    raise exception 'Esa factura no existe o no tienes permiso para eliminarla' using errcode = '42501';
  end if;
  if i.status <> 'draft' then raise exception 'Una factura emitida no se elimina: se anula'; end if;
  delete from public.invoices where id = i.id;
  return jsonb_build_object('id', i.id);
end $$;

-- ───────────────────────── emisión y anulación

-- Asigna el número (con la fila de la secuencia bloqueada), congela la factura y guarda el snapshot.
create function public.issue_invoice(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  i      public.invoices;
  b      public.businesses;
  v_key  uuid := private.txt(p, 'idempotency_key')::uuid;
  v_prev jsonb;
  v_n    int;
  v_doc  jsonb;
  v_snap uuid := gen_random_uuid();
begin
  perform private.require_session();
  select * into i from public.invoices where id = private.txt(p, 'invoice_id')::uuid for update;
  if i.id is null or not private.has_permission(i.business_id, 'invoices.issue') then
    raise exception 'Esa factura no existe o no tienes permiso para emitirla' using errcode = '42501';
  end if;
  v_prev := private.idem_begin(v_key, 'issue_invoice', p);
  if v_prev is not null then return v_prev; end if;
  if i.status <> 'draft' then raise exception 'Esta factura ya no es un borrador'; end if;
  if private.txt(p, 'version') is distinct from i.version::text then
    raise exception 'Este borrador cambió desde que lo abriste. Revísalo antes de emitir';
  end if;

  select * into b from public.businesses where id = i.business_id;
  if not b.active then raise exception 'El negocio está inactivo: no se pueden emitir facturas'; end if;
  if not exists (select 1 from public.invoice_items where invoice_id = i.id) then
    raise exception 'Agrega al menos una línea antes de emitir';
  end if;
  if i.total <= 0 then raise exception 'El total tiene que ser mayor que cero para emitir'; end if;
  if not exists (select 1 from public.business_clients where business_id = i.business_id and client_id = i.client_id) then
    raise exception 'El cliente ya no pertenece a este negocio';
  end if;
  if exists (select 1 from public.invoice_items it where it.invoice_id = i.id and it.end_client_id is not null
             and not exists (select 1 from public.agency_clients ac
                             where ac.agency_id = i.client_id and ac.end_client_id = it.end_client_id)) then
    raise exception 'Hay líneas con un cliente final que no es de esta agencia';
  end if;

  i.issue_date := coalesce(i.issue_date, private.today(i.organization_id));
  i.due_date := coalesce(i.due_date, i.issue_date + b.default_due_days);
  if i.due_date < i.issue_date then raise exception 'El vencimiento no puede ser anterior a la emisión'; end if;

  insert into public.invoice_sequences (business_id, organization_id)
  values (i.business_id, i.organization_id) on conflict (business_id) do nothing;
  select next_number into v_n from public.invoice_sequences where business_id = i.business_id for update;
  update public.invoice_sequences set next_number = v_n + 1 where business_id = i.business_id;

  i.sequence_number := v_n;
  i.invoice_number := b.invoice_prefix || '-' || lpad(v_n::text, greatest(3, length(v_n::text)), '0');

  perform set_config('app.audit_reason', 'Emisión', true);
  update public.invoices set status = 'issued', invoice_number = i.invoice_number, sequence_number = i.sequence_number,
    issue_date = i.issue_date, due_date = i.due_date, issued_at = now(), issued_by = auth.uid()
  where id = i.id;
  perform set_config('app.audit_reason', '', true);

  select * into i from public.invoices where id = i.id;
  v_doc := private.invoice_document(i);
  insert into public.invoice_snapshots (id, organization_id, business_id, invoice_id, version, payload, content_sha256, created_by)
  values (v_snap, i.organization_id, i.business_id, i.id, 1, v_doc, sha256(convert_to(v_doc::text, 'UTF8')), auth.uid());
  update public.invoices set current_snapshot_id = v_snap where id = i.id;

  return private.idem_end(v_key, jsonb_build_object('id', i.id, 'number', i.invoice_number));
end $$;

create function public.void_invoice(p jsonb) returns jsonb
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

-- ───────────────────────── impuestos y numeración

create function public.save_tax_rate(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare t public.tax_rates; v_new boolean := private.txt(p, 'id') is null;
begin
  perform private.require_session();
  if v_new then
    t.business_id := private.txt(p, 'business_id')::uuid;
    perform private.require_permission(t.business_id, 'business.settings');
    select organization_id into t.organization_id from public.businesses where id = t.business_id;
    t.id := gen_random_uuid(); t.active := true; t.created_by := auth.uid(); t.created_at := now(); t.updated_at := now();
  else
    select * into t from public.tax_rates where id = private.txt(p, 'id')::uuid for update;
    if t.id is null or not private.has_permission(t.business_id, 'business.settings') then
      raise exception 'Ese impuesto no existe o no tienes permiso' using errcode = '42501';
    end if;
  end if;
  if p ? 'name' then t.name := private.txt(p, 'name'); end if;
  if p ? 'rate' then t.rate := private.decimal_input(p, 'rate', 4, 'El porcentaje'); end if;
  if p ? 'active' then t.active := coalesce((p->>'active')::boolean, t.active); end if;
  if t.name is null then raise exception 'Falta el nombre del impuesto'; end if;
  if length(t.name) > 60 then raise exception 'El nombre admite hasta 60 caracteres'; end if;
  if t.rate is null or t.rate > 100 then raise exception 'El porcentaje debe estar entre 0 y 100'; end if;
  if exists (select 1 from public.tax_rates where business_id = t.business_id
             and lower(btrim(name)) = lower(btrim(t.name)) and id <> t.id) then
    raise exception 'Ya existe un impuesto con ese nombre';
  end if;

  if v_new then
    insert into public.tax_rates select t.*;
  else
    update public.tax_rates set name = t.name, rate = t.rate, active = t.active where id = t.id;
  end if;
  return jsonb_build_object('id', t.id, 'name', t.name, 'rate', trim_scale(t.rate)::text, 'active', t.active);
end $$;

-- Solo el Owner cambia la numeración (D-016); nunca por debajo de un número ya usado.
create function public.set_invoice_sequence(p jsonb) returns jsonb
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
  select coalesce(max(sequence_number), 0) into v_used from public.invoices where business_id = v_bus;
  if v_next::int <= v_used then
    raise exception 'El próximo número debe ser mayor que el último emitido (%)', v_used;
  end if;
  update public.invoice_sequences set next_number = v_next::int where business_id = v_bus;

  insert into public.audit_logs (organization_id, business_id, actor_user_id, action, entity_type, old_values, new_values, reason)
  values (v_org, v_bus, auth.uid(), 'update', 'invoice_sequences',
          jsonb_build_object('next_number', v_old), jsonb_build_object('next_number', v_next::int), left(v_reason, 500));
  return jsonb_build_object('business_id', v_bus, 'next_number', v_next::int);
end $$;

-- ───────────────────────── enlaces públicos (D-018)

create function public.create_public_link(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  i       public.invoices;
  v_days  int := coalesce(private.txt(p, 'expires_in_days')::int, 30);
  v_token text;
  v_id    uuid;
  v_exp   timestamptz;
begin
  perform private.require_session();
  select * into i from public.invoices where id = private.txt(p, 'invoice_id')::uuid for update;
  if i.id is null or not private.has_permission(i.business_id, 'invoices.share_public') then
    raise exception 'Esa factura no existe o no tienes permiso para compartirla' using errcode = '42501';
  end if;
  if i.status <> 'issued' then raise exception 'Solo se comparten facturas emitidas y no anuladas'; end if;
  if v_days not between 1 and 365 then raise exception 'El enlace puede durar de 1 a 365 días'; end if;

  v_token := rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=');
  v_exp := now() + make_interval(days => v_days);
  insert into public.public_invoice_links (organization_id, business_id, invoice_id, token_hash, expires_at, created_by)
  values (i.organization_id, i.business_id, i.id, sha256(convert_to(v_token, 'UTF8')), v_exp, auth.uid())
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'token', v_token, 'expires_at', v_exp);
end $$;

create function public.revoke_public_link(p_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare l public.public_invoice_links;
begin
  perform private.require_session();
  select * into l from public.public_invoice_links where id = p_id for update;
  if l.id is null or not private.has_permission(l.business_id, 'invoices.share_public') then
    raise exception 'Ese enlace no existe o no tienes permiso' using errcode = '42501';
  end if;
  if l.revoked_at is null then
    perform set_config('app.audit_action', 'revoke', true);
    update public.public_invoice_links set revoked_at = now(), revoked_by = auth.uid() where id = l.id;
    perform set_config('app.audit_action', '', true);
  end if;
  return jsonb_build_object('id', l.id);
end $$;

-- Solo la llama el servidor de la app (service_role), que le pasa la IP del visitante (D-041).
-- Inexistente, caducado, revocado o anulado responden igual: null.
create function public.public_invoice_by_token(p_token text, p_ip text) returns jsonb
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
    'overdue', i.total - v_paid > 0 and i.due_date < private.today(i.organization_id),
    'expires_at', l.expires_at);
end $$;

-- ───────────────────────── permisos de ejecución

-- Postgres concede EXECUTE a PUBLIC en cada función nueva: se retira y se concede solo lo previsto.
revoke execute on function
  private.guard_invoice(), private.guard_invoice_lines(), private.reject_change(), private.guard_business_client(),
  private.invoice_applied(uuid), private.decimal_input(jsonb, text, int, text), private.date_input(jsonb, text, text),
  private.invoice_document(public.invoices),
  public.get_invoice(uuid), public.list_invoices(jsonb), public.list_deliverables(jsonb), public.get_invoice_options(uuid),
  public.save_invoice_draft(jsonb), public.delete_invoice_draft(uuid), public.issue_invoice(jsonb),
  public.void_invoice(jsonb), public.save_tax_rate(jsonb), public.set_invoice_sequence(jsonb),
  public.create_public_link(jsonb), public.revoke_public_link(uuid), public.public_invoice_by_token(text, text)
from public, anon, authenticated;

grant execute on function
  public.get_invoice(uuid), public.list_invoices(jsonb), public.list_deliverables(jsonb), public.get_invoice_options(uuid),
  public.save_invoice_draft(jsonb), public.delete_invoice_draft(uuid), public.issue_invoice(jsonb),
  public.void_invoice(jsonb), public.save_tax_rate(jsonb), public.set_invoice_sequence(jsonb),
  public.create_public_link(jsonb), public.revoke_public_link(uuid)
to authenticated;

grant execute on function public.public_invoice_by_token(text, text) to service_role;

-- ───────────────────────── almacenamiento de documentos (D-014)

-- Bucket privado sin políticas: solo el servidor lee y escribe los PDF y PNG generados.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('documents', 'documents', false, 10485760, array['application/pdf', 'image/png'])
    on conflict (id) do nothing;
  end if;
end $$;
