-- Documento de factura con el diseño nuevo (D-050…D-052).
--   · número de contrato y varios períodos de servicio por factura (uno por línea);
--   · condiciones de pago y contrato por cliente dentro de cada negocio;
--   · los archivos generados se guardan por versión: plantilla + importe cobrado a esa fecha.
-- Las facturas ya emitidas no cambian: su snapshot sigue siendo el que se congeló al emitir.

alter table public.invoices
  add column contract_number text check (length(contract_number) between 1 and 60);

alter table public.invoice_items
  add column service_period_start date,
  add column service_period_end   date,
  add constraint invoice_items_period_pair check ((service_period_start is null) = (service_period_end is null)),
  add constraint invoice_items_period_order check (service_period_end >= service_period_start);

alter table public.business_clients
  add column payment_terms   text check (length(payment_terms) between 1 and 4000),
  add column contract_number text check (length(contract_number) between 1 and 60);

-- Las condiciones pactadas con un cliente no son datos básicos: se leen solo por función.
revoke select on public.business_clients from authenticated;
grant select (organization_id, business_id, client_id, created_at) on public.business_clients to authenticated;

alter table public.document_versions
  add column render_key text not null default 'v1' check (render_key ~ '^[a-z0-9]+(:[0-9.]+)?$');
alter table public.document_versions drop constraint document_versions_snapshot_id_kind_key;
alter table public.document_versions add constraint document_versions_render unique (snapshot_id, kind, render_key);

-- ───────────────────────── condiciones por cliente

create function public.get_client_billing(p_client uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_session();
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'business_id', b.id, 'business_name', b.name, 'accent', b.accent,
      'payment_terms', bc.payment_terms, 'contract_number', bc.contract_number,
      'default_terms', b.default_terms,
      'can_edit', b.active and b.id in (select private.business_ids('clients.write'))) order by b.name), '[]'::jsonb)
    from public.business_clients bc join public.businesses b on b.id = bc.business_id
    where bc.client_id = p_client and b.id in (select private.business_ids('clients.read')));
end $$;

create function public.save_client_billing(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_bus      uuid := private.txt(p, 'business_id')::uuid;
  v_client   uuid := private.txt(p, 'client_id')::uuid;
  v_terms    text := private.txt(p, 'payment_terms');
  v_contract text := private.txt(p, 'contract_number');
begin
  perform private.require_permission(v_bus, 'clients.write');
  if length(v_terms) > 4000 then raise exception 'Las condiciones admiten hasta 4000 caracteres'; end if;
  if length(v_contract) > 60 then raise exception 'El número de contrato admite hasta 60 caracteres'; end if;
  update public.business_clients set payment_terms = v_terms, contract_number = v_contract
   where business_id = v_bus and client_id = v_client;
  if not found then raise exception 'Ese cliente no pertenece a este negocio'; end if;
  return jsonb_build_object('business_id', v_bus, 'client_id', v_client);
end $$;

-- ───────────────────────── funciones de la Fase 3 ampliadas

create or replace function private.invoice_document(i public.invoices) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'schema', 2,
    'number', i.invoice_number,
    'contract_number', i.contract_number,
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
        'drive_url', it.drive_url, 'notes', it.notes, 'end_client_name', e.name,
        'service_period_start', it.service_period_start, 'service_period_end', it.service_period_end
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

create or replace function public.get_invoice_options(p_business uuid) returns jsonb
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
        'payment_terms', bc.payment_terms, 'contract_number', bc.contract_number,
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

create or replace function public.save_invoice_draft(p jsonb) returns jsonb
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
  v_from       date;
  v_to         date;
  v_env_from   date;
  v_env_to     date;
  v_all_own    boolean := true;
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

  i.contract_number := private.txt(p, 'contract_number');
  if length(i.contract_number) > 60 then raise exception 'El número de contrato admite hasta 60 caracteres'; end if;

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

    -- Período propio de la línea: una factura puede cubrir varios. Sin él, vale el de la factura.
    v_from := private.date_input(item, 'service_period_start', format('Línea %s: el inicio del período', n));
    v_to := private.date_input(item, 'service_period_end', format('Línea %s: el fin del período', n));
    if (v_from is null) <> (v_to is null) then
      raise exception 'Línea %: el período necesita fecha de inicio y de fin', n;
    end if;
    if v_to < v_from then raise exception 'Línea %: el período termina antes de empezar', n; end if;
    v_all_own := v_all_own and v_from is not null;
    v_env_from := least(v_env_from, v_from);
    v_env_to := greatest(v_env_to, v_to);

    v_sub := v_sub + v_total_line;
    v_line_disc := v_line_disc + v_disc;
    v_lines := v_lines || jsonb_build_object(
      'end_client_id', v_end, 'service_id', v_service.id, 'service_name', v_service.name, 'unit', v_service.unit,
      'item_type', v_type, 'description', v_desc, 'quantity', v_qty, 'unit_price', v_price, 'line_discount', v_disc,
      'line_total', v_total_line, 'drive_url', v_url, 'notes', private.txt(item, 'notes'), 'sort_order', n,
      'service_period_start', v_from, 'service_period_end', v_to);
  end loop;

  -- Si cada línea tiene su período, el de la factura es el tramo que los cubre a todos.
  if v_all_own and v_env_from is not null then
    i.service_period_start := v_env_from;
    i.service_period_end := v_env_to;
  end if;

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
      internal_notes = i.internal_notes, contract_number = i.contract_number, version = i.version
    where id = i.id;
  end if;

  insert into public.invoice_items (organization_id, business_id, invoice_id, end_client_id, service_id, service_name,
    unit, item_type, description, quantity, unit_price, line_discount, line_total, drive_url, notes, sort_order,
    service_period_start, service_period_end)
  select i.organization_id, i.business_id, i.id, x.end_client_id, x.service_id, x.service_name,
    x.unit, x.item_type, x.description, x.quantity, x.unit_price, x.line_discount, x.line_total, x.drive_url, x.notes, x.sort_order,
    x.service_period_start, x.service_period_end
  from jsonb_to_recordset(v_lines) as x(end_client_id uuid, service_id uuid, service_name text, unit text, item_type text,
    description text, quantity numeric, unit_price numeric, line_discount numeric, line_total numeric, drive_url text,
    notes text, sort_order int, service_period_start date, service_period_end date);

  insert into public.invoice_taxes (organization_id, business_id, invoice_id, tax_rate_id, name_snapshot, rate_snapshot,
    base_amount, amount)
  select i.organization_id, i.business_id, i.id, x.tax_rate_id, x.name_snapshot, x.rate_snapshot, x.base_amount, x.amount
  from jsonb_to_recordset(v_taxes) as x(tax_rate_id uuid, name_snapshot text, rate_snapshot numeric,
    base_amount numeric, amount numeric);

  return private.idem_end(case when v_new then v_key end,
    jsonb_build_object('id', i.id, 'version', i.version, 'status', i.status,
                       'total', round(i.total, d)::text, 'currency', i.currency));
end $$;

create or replace function public.list_deliverables(p jsonb) returns jsonb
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
    select it.id, it.business_id, i.invoice_number, i.status,
           coalesce(it.service_period_start, i.service_period_start) as service_period_start,
           coalesce(it.service_period_end, i.service_period_end) as service_period_end,
           c.name as client_name, e.name as end_client_name, it.service_name, it.description,
           trim_scale(it.quantity)::text as quantity, it.unit, it.drive_url,
           row_number() over (order by coalesce(it.service_period_start, i.service_period_start, i.issue_date, i.created_at::date) desc,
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

revoke execute on function public.get_client_billing(uuid), public.save_client_billing(jsonb) from public, anon, authenticated;
grant execute on function public.get_client_billing(uuid), public.save_client_billing(jsonb) to authenticated;
