-- Generado por cliente (con borradores), quién debe, servicio principal y tasas automáticas.
-- Decisiones: D-074 a D-077. Solo añade: ninguna factura, pago, gasto ni tasa existente cambia.

-- ───────────────────────── servicio principal

-- Las líneas sin servicio del catálogo cuentan en los reportes como el servicio principal de su negocio.
-- La factura no se toca: solo cambia cómo se agrupa.
alter table public.services add column is_default boolean not null default false;
create unique index services_one_default on public.services (business_id) where is_default;

create or replace function private.service_json(s public.services, p_prices boolean) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', s.id, 'business_id', s.business_id, 'name', s.name, 'category', s.category, 'unit', s.unit,
    'description', s.description, 'active', s.active, 'is_default', s.is_default, 'sort_order', s.sort_order, 'updated_at', s.updated_at
  ) || case when p_prices then jsonb_build_object('default_price', s.default_price, 'currency', s.currency)
            else '{}'::jsonb end
$$;

create or replace function public.save_service(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s        public.services;
  v_new    boolean := private.txt(p, 'id') is null;
  v_key    uuid := private.txt(p, 'idempotency_key')::uuid;
  v_prev   jsonb;
  v_price  text := private.txt(p, 'default_price');
  v_places smallint;
begin
  perform private.require_session();
  if v_new then
    s.business_id := private.txt(p, 'business_id')::uuid;
    perform private.require_permission(s.business_id, 'services.write');
    v_prev := private.idem_begin(v_key, 'save_service', p);
    if v_prev is not null then return v_prev; end if;
    select b.organization_id, b.base_currency into s.organization_id, s.currency
    from public.businesses b where b.id = s.business_id;
    s.id := gen_random_uuid(); s.category := 'other'; s.unit := 'unit'; s.active := true; s.is_default := false;
    s.sort_order := coalesce((select max(sort_order) from public.services where business_id = s.business_id), 0) + 1;
    s.created_by := auth.uid(); s.created_at := now(); s.updated_at := now();
  else
    select * into s from public.services where id = private.txt(p, 'id')::uuid for update;
    if s.id is null then raise exception 'Ese servicio no existe o no tienes permiso para editarlo' using errcode = '42501'; end if;
    perform private.require_permission(s.business_id, 'services.write');
  end if;

  -- Quien no ve precios tampoco los cambia (el Team Member nunca recibe precios, PERMISSIONS.md).
  if (p ? 'default_price' or p ? 'currency') and not private.has_permission(s.business_id, 'services.read') then
    raise exception 'No tienes permiso para cambiar precios' using errcode = '42501', detail = 'services.read';
  end if;

  if p ? 'name'        then s.name := regexp_replace(private.txt(p, 'name'), '\s+', ' ', 'g'); end if;
  if p ? 'category'    then s.category := coalesce(private.txt(p, 'category'), s.category); end if;
  if p ? 'unit'        then s.unit := coalesce(private.txt(p, 'unit'), s.unit); end if;
  if p ? 'currency'    then s.currency := upper(coalesce(private.txt(p, 'currency'), s.currency)); end if;
  if p ? 'description' then s.description := private.txt(p, 'description'); end if;
  if p ? 'active'      then s.active := coalesce((p->>'active')::boolean, s.active); end if;
  if p ? 'is_default'  then s.is_default := coalesce((p->>'is_default')::boolean, s.is_default); end if;
  if p ? 'default_price' then
    if v_price is not null and v_price !~ '^\d{1,14}(\.\d{1,4})?$' then
      raise exception 'El precio sugerido debe ser un número positivo, con punto decimal';
    end if;
    s.default_price := v_price::numeric;
  end if;

  if s.name is null then raise exception 'Falta el nombre del servicio'; end if;
  if length(s.name) > 120 then raise exception 'El nombre admite hasta 120 caracteres'; end if;
  if s.category not in ('short_video', 'long_video', 'podcast', 'ad', 'audit', 'strategy', 'planning', 'consulting', 'other') then
    raise exception 'La categoría no es válida';
  end if;
  if s.unit not in ('video', 'episode', 'piece', 'month', 'hour', 'session', 'project', 'unit') then
    raise exception 'La unidad no es válida';
  end if;
  if length(coalesce(s.description, '')) > 2000 then raise exception 'La descripción admite hasta 2000 caracteres'; end if;
  select decimal_places into v_places from public.currencies where code = s.currency and active;
  if v_places is null then raise exception 'La moneda no está activa'; end if;
  if s.default_price is not null and s.default_price <> round(s.default_price, v_places) then
    raise exception 'El precio en % admite hasta % decimales', s.currency, v_places;
  end if;
  if exists (select 1 from public.services
             where business_id = s.business_id and lower(btrim(name)) = lower(btrim(s.name)) and id <> s.id) then
    raise exception 'Ya existe un servicio llamado "%" en este negocio', s.name;
  end if;

  if s.is_default and not s.active then raise exception 'El servicio principal tiene que estar activo: marca otro como principal antes de desactivarlo'; end if;

  -- Un solo servicio principal por negocio: marcar otro desmarca el anterior.
  if s.is_default then
    update public.services set is_default = false where business_id = s.business_id and is_default and id <> s.id;
  end if;
  if v_new then
    insert into public.services select s.*;
  else
    update public.services set name = s.name, category = s.category, unit = s.unit, default_price = s.default_price,
      currency = s.currency, description = s.description, active = s.active,
      is_default = s.is_default
    where id = s.id;
  end if;

  return private.idem_end(case when v_new then v_key end,
    (select private.service_json(x, private.has_permission(x.business_id, 'services.read')) from public.services x where x.id = s.id));
end $$;

create or replace function private.line_ops(p_ids uuid[], p_basis text, p_from date, p_to date, p_target text)
returns table (invoice_id uuid, op_date date, business_id uuid, client_id uuid, end_client_id uuid, service_id uuid,
               service_name text, unit text, quantity numeric, currency text, amount numeric, converted numeric)
language sql stable security definer set search_path = ''
as $$
  with inv as (
    select o.*, i.service_period_end as spe, c.decimal_places as dp, t.decimal_places as dt
    from private.money_ops(p_ids, array['issue'], null, null, p_target) o
    join public.invoices i on i.id = o.source_id
    join public.currencies c on c.code = o.currency join public.currencies t on t.code = p_target
  ), lines as (
    select inv.source_id, case when p_basis = 'issue' then inv.op_date else coalesce(it.service_period_end, inv.spe, inv.op_date) end as d,
           inv.business_id, inv.client_id, it.end_client_id, coalesce(it.service_id, ds.id) as service_id,
           coalesce(it.service_name, ds.name) as service_name, coalesce(it.unit, ds.unit) as unit, it.quantity,
           inv.currency, inv.amount, inv.converted, inv.dp, inv.dt,
           sum(it.line_total) over w as hi, sum(it.line_total) over w - it.line_total as lo,
           nullif(sum(it.line_total) over (partition by inv.source_id), 0) as whole
    from inv join public.invoice_items it on it.invoice_id = inv.source_id
    left join public.services ds on ds.business_id = inv.business_id and ds.is_default
                                and it.service_id is null and it.service_name is null and it.item_type = 'service'
    window w as (partition by inv.source_id order by it.sort_order)
  )
  select l.source_id, l.d, l.business_id, l.client_id, l.end_client_id, l.service_id, l.service_name, l.unit, l.quantity, l.currency,
         coalesce(round(l.amount * l.hi / l.whole, l.dp) - round(l.amount * l.lo / l.whole, l.dp), 0),
         case when l.converted is not null
              then coalesce(round(l.converted * l.hi / l.whole, l.dt) - round(l.converted * l.lo / l.whole, l.dt), 0) end
  from lines l
  where (p_from is null or l.d >= p_from) and (p_to is null or l.d <= p_to)
$$;

-- ───────────────────────── generado por cliente

-- Todo lo trabajado en un período de servicio: lo emitido (idéntico a «Ingresos») más los borradores, siempre
-- distinguidos. Un borrador se convierte con la tasa de su fecha de emisión prevista, nunca con una futura.
create function private.generated_ops(p_ids uuid[], p_from date, p_to date, p_target text, p_client uuid)
returns table (source_id uuid, client_id uuid, draft boolean, converted numeric)
language sql stable security definer set search_path = ''
as $$
  with lines as (
    select i.id, i.organization_id as org, i.client_id, i.currency::text as cur, i.total,
           least(coalesce(i.issue_date, private.today(i.organization_id)), private.today(i.organization_id)) as d,
           coalesce(it.service_period_end, i.service_period_end, i.issue_date, private.today(i.organization_id)) as sd,
           it.line_total / nullif(sum(it.line_total) over (partition by i.id), 0) as part
    from public.invoices i join public.invoice_items it on it.invoice_id = i.id
    where i.business_id = any (p_ids) and i.status = 'draft' and i.import_reverted_at is null
      and (p_client is null or i.client_id = p_client)
  )
  select o.source_id, o.client_id, false, o.converted
  from private.money_ops(p_ids, array['service'], p_from, p_to, p_target) o
  where p_client is null or o.client_id = p_client
  union all
  select l.id, l.client_id, true, sum(l.total * l.part * r.num / r.den)
  from lines l
  left join lateral private.rate_on(l.org, l.cur, p_target, l.d) r on true
  where l.part is not null and (p_from is null or l.sd >= p_from) and (p_to is null or l.sd <= p_to)
  group by l.id, l.client_id
$$;

create function public.get_generated(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_ids   uuid[] := private.report_scope(p);
  v_cur   text := private.report_currency(p);
  v_from  date := private.date_input(p, 'from', 'La fecha inicial');
  v_to    date := private.date_input(p, 'to', 'La fecha final');
  v_cfrom date := private.date_input(p, 'compare_from', 'La fecha inicial de la comparación');
  v_cto   date := private.date_input(p, 'compare_to', 'La fecha final de la comparación');
  v_client uuid := private.txt(p, 'client_id')::uuid;
  d int;
begin
  if v_from > v_to then raise exception 'La fecha inicial no puede ser posterior a la final'; end if;
  select decimal_places into d from public.currencies where code = v_cur;
  return (
    with ops as materialized (select * from private.generated_ops(v_ids, v_from, v_to, v_cur, v_client)),
    by_client as (
      select c.id, c.name, round(coalesce(sum(o.converted), 0), d) as a,
             round(coalesce(sum(o.converted) filter (where o.draft), 0), d) as dr, count(distinct o.source_id)::int as n
      from ops o join public.clients c on c.id = o.client_id group by c.id, c.name
    )
    select jsonb_build_object(
      'currency', v_cur,
      'total', round(coalesce(sum(b.a), 0), d)::text,
      'drafts', round(coalesce(sum(b.dr), 0), d)::text,
      'issued', round(coalesce(sum(b.a - b.dr), 0), d)::text,
      'count', coalesce(sum(b.n), 0)::int,
      'draft_count', (select count(distinct o.source_id)::int from ops o where o.draft),
      'missing', (select count(distinct o.source_id)::int from ops o where o.converted is null),
      'previous', case when v_cfrom is not null and v_cto is not null then
        (select round(sum(x.converted), d)::text from private.generated_ops(v_ids, v_cfrom, v_cto, v_cur, v_client) x) end,
      'clients', coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'amount', b.a::text, 'drafts', b.dr::text,
          'count', b.n, 'share', private.pct(b.a, (select sum(z.a) from by_client z))) order by b.a desc, b.name), '[]'::jsonb))
    from by_client b);
end $$;

-- ───────────────────────── quién debe

-- Saldos por cobrar agrupados por cliente, con sus facturas. Mismos saldos que get_analytics (sección open).
create function public.get_debtors(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_ids   uuid[] := private.report_scope(p);
  v_org   uuid := private.txt(p, 'organization_id')::uuid;
  v_cur   text := private.report_currency(p);
  v_at    date := least(private.today(v_org), coalesce(private.date_input(p, 'to', 'La fecha final'), private.today(v_org)));
  v_client uuid := private.txt(p, 'client_id')::uuid;
  d int;
begin
  select decimal_places into d from public.currencies where code = v_cur;
  return (
    select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'amount', round(coalesce(s.a, 0), d)::text,
             'missing', s.x, 'days', s.days, 'invoices', s.docs) order by s.a desc nulls last, s.name), '[]'::jsonb)
    from (select c.id, c.name, sum(o.converted) as a, (count(*) filter (where o.converted is null))::int as x, max(o.days) as days,
                 jsonb_agg(jsonb_build_object('id', o.source_id, 'number', o.ref, 'date', o.doc_date, 'due_date', o.due_date,
                   'currency', o.currency, 'balance', round(o.balance, cur.decimal_places)::text, 'days', o.days)
                   order by o.days desc, o.ref) as docs
          from private.open_items(v_ids, v_at, v_cur) o
          join public.clients c on c.id = o.client_id
          join public.currencies cur on cur.code = o.currency
          where o.kind = 'receivable' and (v_client is null or o.client_id = v_client)
          group by c.id, c.name) s);
end $$;

-- ───────────────────────── tasas automáticas

-- Más filas para los formularios: con tres tasas al día, 200 no llegaban a tres meses.
create or replace function private.rate_options(p_org uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'base', r.base, 'quote', r.quote, 'rate', trim_scale(r.rate)::text,
                                               'effective_date', r.effective_date, 'source', r.source)
                            order by r.effective_date desc, r.created_at desc), '[]'::jsonb)
  from (select * from private.usable_rates(p_org) x order by x.effective_date desc, x.created_at desc limit 600) r
$$;

-- Qué tasas USD → moneda faltan: la de hoy y las de las fechas con operaciones que no tienen ninguna de los siete días
-- anteriores. Una tasa manual, en cualquiera de los dos sentidos, cuenta: la automática nunca la pisa.
create function private.rate_gaps(p_org uuid) returns table (d date, code text)
language sql stable security definer set search_path = ''
as $$
  with days as (
    select private.today(p_org) as d
    union select issue_date from public.invoices where organization_id = p_org and status <> 'void'
    union select payment_date from public.payments where organization_id = p_org and status = 'confirmed'
    union select expense_date from public.expenses where organization_id = p_org and status = 'active'
    union select payment_date from public.expense_disbursements where organization_id = p_org and status = 'confirmed'
  )
  select days.d, c.code::text
  from days cross join public.currencies c
  where c.active and c.code <> 'USD' and days.d <= private.today(p_org)
    and not exists (
      select 1 from private.usable_rates(p_org) r
      where ((r.base = 'USD' and r.quote = c.code) or (r.base = c.code and r.quote = 'USD'))
        and r.effective_date <= days.d
        and r.effective_date > days.d - case when days.d = private.today(p_org) then 1 else 7 end)
$$;

-- Solo para el servidor (service_role): las fechas y monedas que hay que pedir al proveedor, de la más reciente a la más antigua.
create function public.rate_sync_plan() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'dates', coalesce((select jsonb_agg(s.d order by s.d desc)
                       from (select distinct g.d from public.organizations o cross join lateral private.rate_gaps(o.id) g) s), '[]'::jsonb),
    'currencies', (select coalesce(jsonb_agg(c.code order by c.code), '[]'::jsonb) from public.currencies c where c.active and c.code <> 'USD'))
$$;

-- Guarda las tasas del proveedor donde faltan. Repetirla no duplica nada. Una tasa que se aleja más de un 25 % de otra del
-- mismo par a menos de 45 días no se guarda: se informa y queda para revisión.
create function public.sync_exchange_rates(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_source text := 'provider:' || coalesce(private.txt(p, 'provider'), '');
  g record; v_rate numeric; v_near numeric; v_saved int := 0; v_odd int := 0;
begin
  if v_source !~ '^provider:[a-z0-9_-]+$' then raise exception 'Falta el proveedor de las tasas'; end if;
  perform pg_advisory_xact_lock(hashtext('sync_exchange_rates'));
  for g in
    select o.id as org, x.d, x.code from public.organizations o cross join lateral private.rate_gaps(o.id) x
    where p->'days' ? x.d::text order by o.id, x.d, x.code
  loop
    v_rate := round((p->'days'->(g.d::text)->>g.code)::numeric, 10);
    continue when v_rate is null or v_rate <= 0;
    select case when r.base = 'USD' then r.rate else 1 / r.rate end into v_near
    from private.usable_rates(g.org) r
    where ((r.base = 'USD' and r.quote = g.code) or (r.base = g.code and r.quote = 'USD')) and abs(r.effective_date - g.d) <= 45
    order by abs(r.effective_date - g.d), r.created_at desc limit 1;
    if v_near is not null and abs(v_rate / v_near - 1) > 0.25 then v_odd := v_odd + 1; continue; end if;
    insert into public.exchange_rates (organization_id, base, quote, rate, effective_date, source, fetched_at)
    values (g.org, 'USD', g.code, v_rate, g.d, v_source, now());
    v_saved := v_saved + 1;
  end loop;
  return jsonb_build_object('saved', v_saved, 'odd', v_odd);
end $$;

-- ───────────────────────── permisos de ejecución

revoke execute on function
  private.generated_ops(uuid[], date, date, text, uuid), private.rate_gaps(uuid),
  public.get_generated(jsonb), public.get_debtors(jsonb), public.rate_sync_plan(), public.sync_exchange_rates(jsonb)
from public, anon, authenticated;
grant execute on function public.get_generated(jsonb), public.get_debtors(jsonb) to authenticated;
grant execute on function public.rate_sync_plan(), public.sync_exchange_rates(jsonb) to service_role;
