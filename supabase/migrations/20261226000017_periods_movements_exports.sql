-- Facturas por período y mes, ingresos por cliente en cada criterio, movimientos y exportaciones.
-- Decisiones: D-080 a D-083. Solo añade y redefine lecturas: ninguna tabla ni registro cambia.

-- ───────────────────────── facturas por período

-- Facturas de unos negocios con sus filtros y su fecha según el criterio elegido (date_field):
--   issue    fecha de emisión; un borrador sin fecha es trabajo de hoy
--   service  fin del período de servicio de sus líneas, el mismo criterio de «Generado»
--   due      vencimiento
--   payment  fecha del último cobro que la salda, dentro del período
create function private.invoice_rows(p jsonb, p_ids uuid[])
returns table (id uuid, organization_id uuid, business_id uuid, client_id uuid, client_name text, invoice_number text,
               sequence_number bigint, status text, issue_date date, due_date date, service_period_start date, service_period_end date,
               currency text, places int, total numeric, paid numeric, balance numeric, overdue boolean, group_date date, created_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_client uuid := private.txt(p, 'client_id')::uuid;
  v_end    uuid := private.txt(p, 'end_client_id')::uuid;
  v_status text := coalesce(private.txt(p, 'status'), 'all');
  v_field  text := coalesce(private.txt(p, 'date_field'), 'issue');
  v_from   date := private.date_input(p, 'from', 'La fecha inicial');
  v_to     date := private.date_input(p, 'to', 'La fecha final');
  v_q      text := private.txt(p, 'q');
  v_like   text;
  v_today  date := private.today(private.txt(p, 'organization_id')::uuid);
begin
  if v_status not in ('all', 'draft', 'pending', 'overdue', 'paid', 'void') then raise exception 'El filtro de estado no es válido'; end if;
  if v_field not in ('issue', 'service', 'due', 'payment') then raise exception 'El criterio de fecha no es válido'; end if;
  if v_from > v_to then raise exception 'La fecha inicial no puede ser posterior a la final'; end if;
  if v_q is not null then
    v_like := '%' || replace(replace(replace(left(v_q, 100), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  return query
  with base as (
    select i.*, c.name as cname, cur.decimal_places::int as dp, private.invoice_applied(i.id) as applied,
           case v_field
             when 'issue' then coalesce(i.issue_date, case when i.status = 'draft' then v_today end)
             when 'due' then i.due_date
             when 'service' then (
               select max(s.d) from (
                 select coalesce(it.service_period_end, i.service_period_end, i.issue_date, v_today) as d
                 from public.invoice_items it where it.invoice_id = i.id) s
               where (v_from is null or s.d >= v_from) and (v_to is null or s.d <= v_to))
             else (
               select max(y.payment_date) from public.payment_allocations a join public.payments y on y.id = a.payment_id
               where a.invoice_id = i.id and a.status = 'active' and y.status = 'confirmed'
                 and (v_from is null or y.payment_date >= v_from) and (v_to is null or y.payment_date <= v_to))
           end as gd
    from public.invoices i
    join public.clients c on c.id = i.client_id
    join public.currencies cur on cur.code = i.currency
    where i.business_id = any (p_ids) and i.import_reverted_at is null
      and (v_client is null or i.client_id = v_client)
      and (v_end is null or exists (select 1 from public.invoice_items it where it.invoice_id = i.id and it.end_client_id = v_end))
      and (v_like is null or i.invoice_number ilike v_like or c.name ilike v_like)
  ), derived as (
    select b.*, case when b.status = 'issued' then b.total - b.applied else 0 end as bal from base b
  )
  select d.id, d.organization_id, d.business_id, d.client_id, d.cname, d.invoice_number, d.sequence_number::bigint, d.status,
         d.issue_date, d.due_date, d.service_period_start, d.service_period_end, d.currency::text, d.dp, d.total, d.applied, d.bal,
         coalesce(d.bal > 0 and d.due_date < v_today, false), d.gd, d.created_at
  from derived d
  where ((v_from is null and v_to is null and v_field <> 'payment')
         or (d.gd is not null and (v_from is null or d.gd >= v_from) and (v_to is null or d.gd <= v_to)))
    and case v_status
          when 'draft' then d.status = 'draft'
          when 'void' then d.status = 'void'
          when 'pending' then d.bal > 0
          when 'overdue' then d.bal > 0 and d.due_date < v_today
          when 'paid' then d.status = 'issued' and d.bal = 0
          else true
        end;
end $$;

-- Negocios cuyas facturas puede ver con importes quien pregunta. Sin ninguno, 42501.
create function private.invoice_scope(p jsonb) returns uuid[]
language plpgsql stable security definer set search_path = ''
as $$
declare v_org uuid := private.txt(p, 'organization_id')::uuid; v_bus uuid := private.txt(p, 'business_id')::uuid; v_ids uuid[];
begin
  perform private.require_session();
  v_ids := array(select b.id from public.businesses b
                 where b.organization_id = v_org and (v_bus is null or b.id = v_bus)
                   and b.id in (select private.business_ids('invoices.read'))
                   and b.id in (select private.business_ids('invoices.read_amounts')));
  if cardinality(v_ids) = 0 then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'invoices.read';
  end if;
  return v_ids;
end $$;

-- Lista paginada. Con `group` = true ordena por mes; `month` (YYYY-MM o «none») trae solo ese grupo.
-- `months` resume todos los grupos del filtro, cada moneda por separado, aunque la página no los traiga.
create or replace function public.list_invoices(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_ids   uuid[] := private.invoice_scope(p);
  v_size  int  := coalesce(private.txt(p, 'page_size')::int, 25);
  v_page  int  := greatest(coalesce(private.txt(p, 'page')::int, 1), 1);
  v_group boolean := coalesce((p->>'group')::boolean, false);
  v_month text := private.txt(p, 'month');
  v_sort  text := coalesce(private.txt(p, 'sort'), 'default');
  v_desc  boolean := coalesce(private.txt(p, 'dir'), 'desc') <> 'asc';
begin
  if v_size not in (10, 25, 50, 100) then v_size := 25; end if;
  if v_sort not in ('default', 'number', 'status', 'client', 'issue', 'service', 'total', 'paid', 'balance', 'due') then
    raise exception 'Ese orden no es válido';
  end if;
  return (
    with rows as materialized (
      select r.*, coalesce(to_char(r.group_date, 'YYYY-MM'), 'none') as mm from private.invoice_rows(p, v_ids) r
    ), keyed as (
      -- Una clave de texto y otra numérica bastan para todos los órdenes.
      select r.*,
             case v_sort when 'client' then lower(r.client_name)
                         when 'status' then case r.status when 'draft' then '1' when 'void' then '5' else
                           case when r.balance = 0 then '4' when r.overdue then '2' else '3' end end end as kt,
             case v_sort when 'number' then r.sequence_number when 'total' then r.total when 'paid' then r.paid when 'balance' then r.balance
                         when 'issue' then r.issue_date - date '2000-01-01' when 'due' then r.due_date - date '2000-01-01'
                         when 'service' then r.service_period_end - date '2000-01-01' end as kn
      from rows r where v_month is null or r.mm = v_month
    ), ordered as (
      select k.*, row_number() over (order by
        case when v_group and k.mm <> 'none' then k.mm end desc nulls last,
        case when v_desc then k.kt end desc nulls last, case when not v_desc then k.kt end nulls last,
        case when v_desc then k.kn end desc nulls last, case when not v_desc then k.kn end nulls last,
        (k.status = 'draft') desc, k.issue_date desc nulls first, k.sequence_number desc nulls first, k.created_at desc, k.id) as ord
      from keyed k
    )
    select jsonb_build_object(
      'total', (select count(*)::int from ordered), 'page', v_page, 'page_size', v_size,
      'items', (select coalesce(jsonb_agg(jsonb_build_object(
          'id', o.id, 'business_id', o.business_id, 'client_id', o.client_id, 'client_name', o.client_name,
          'number', o.invoice_number, 'status', o.status, 'overdue', o.overdue,
          'issue_date', o.issue_date, 'due_date', o.due_date,
          'service_period_start', o.service_period_start, 'service_period_end', o.service_period_end,
          'currency', o.currency, 'total', round(o.total, o.places)::text, 'paid', round(o.paid, o.places)::text,
          'balance', round(o.balance, o.places)::text, 'month', o.mm) order by o.ord), '[]'::jsonb)
        from ordered o where o.ord > (v_page - 1) * v_size and o.ord <= v_page * v_size),
      -- Por cobrar y vencido de todo el alcance (cliente incluido, sin período ni estado): es un saldo de hoy.
      'summary', (select coalesce(jsonb_agg(jsonb_build_object('currency', s.currency, 'receivable', s.r, 'overdue', s.o) order by s.currency), '[]'::jsonb)
        from (select b.currency, round(sum(b.balance), max(b.places))::text as r,
                     round(coalesce(sum(b.balance) filter (where b.overdue), 0), max(b.places))::text as o
              from private.invoice_rows(p - 'from' - 'to' - 'status' - 'q' - 'date_field', v_ids) b
              where b.balance > 0 group by b.currency) s),
      -- Facturado = emitidas; los borradores van aparte y las anuladas no suman.
      'totals', (select coalesce(jsonb_agg(jsonb_build_object('currency', t.currency, 'count', t.n, 'issued', round(t.issued, t.dp)::text,
                          'drafts', round(t.drafts, t.dp)::text, 'draft_count', t.dn, 'paid', round(t.paid, t.dp)::text,
                          'balance', round(t.bal, t.dp)::text) order by t.issued desc, t.currency), '[]'::jsonb)
        from (select r.currency, max(r.places) as dp, count(*)::int as n, coalesce(sum(r.total) filter (where r.status = 'issued'), 0) as issued,
                     coalesce(sum(r.total) filter (where r.status = 'draft'), 0) as drafts, (count(*) filter (where r.status = 'draft'))::int as dn,
                     coalesce(sum(r.paid) filter (where r.status = 'issued'), 0) as paid, sum(r.balance) as bal
              from rows r group by r.currency) t),
      'months', case when v_group then (select coalesce(jsonb_agg(jsonb_build_object('month', g.mm, 'count', g.n, 'totals', g.t) order by g.mm desc), '[]'::jsonb)
        from (select c.mm, sum(c.n)::int as n, jsonb_agg(jsonb_build_object('currency', c.currency, 'issued', round(c.issued, c.dp)::text,
                       'drafts', round(c.drafts, c.dp)::text, 'draft_count', c.dn, 'paid', round(c.paid, c.dp)::text,
                       'balance', round(c.bal, c.dp)::text) order by c.issued desc, c.currency) as t
              from (select r.mm, r.currency, max(r.places) as dp, count(*) as n, coalesce(sum(r.total) filter (where r.status = 'issued'), 0) as issued,
                           coalesce(sum(r.total) filter (where r.status = 'draft'), 0) as drafts, (count(*) filter (where r.status = 'draft'))::int as dn,
                           coalesce(sum(r.paid) filter (where r.status = 'issued'), 0) as paid, sum(r.balance) as bal
                    from rows r group by r.mm, r.currency) c group by c.mm) g) else '[]'::jsonb end));
end $$;

-- Años con registros en lo que la persona puede ver: el selector de períodos no depende de una lista escrita a mano.
create function public.list_years(p_org uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('min', min(extract(year from s.d))::int, 'max', max(extract(year from s.d))::int)
  from (
    select unnest(array[min(issue_date), max(issue_date), min(service_period_end), max(service_period_end), max(due_date)]) as d
    from public.invoices where organization_id = p_org and import_reverted_at is null and business_id in (select private.business_ids('invoices.read'))
    union all
    select unnest(array[min(payment_date), max(payment_date)]) from public.payments
    where organization_id = p_org and import_reverted_at is null and business_id in (select private.business_ids('payments.read'))
    union all
    select unnest(array[min(expense_date), max(expense_date)]) from public.expenses
    where organization_id = p_org and import_reverted_at is null and business_id in (select private.business_ids('expenses.read'))
  ) s
$$;

-- ───────────────────────── ingresos por cliente, en cualquier criterio

-- Cada línea cuenta una sola vez: para quien paga, o para el cliente final de la agencia (p_end), nunca para los dos.
--   service  emitido y borradores por período de servicio (Generado)
--   issue    emitido por fecha de emisión (Facturado)
--   cash     cobros por fecha de pago (Cobrado); un cobro no se reparte entre clientes finales
create function private.client_ops(p_ids uuid[], p_basis text, p_from date, p_to date, p_target text, p_client uuid, p_end boolean)
returns table (source_id uuid, op_date date, client_id uuid, payer_id uuid, draft boolean, converted numeric)
language sql stable security definer set search_path = ''
as $$
  with drafts as (
    select i.id, i.organization_id as org, i.client_id, it.end_client_id, i.currency::text as cur, i.total,
           least(coalesce(i.issue_date, private.today(i.organization_id)), private.today(i.organization_id)) as d,
           coalesce(it.service_period_end, i.service_period_end, i.issue_date, private.today(i.organization_id)) as sd,
           it.line_total / nullif(sum(it.line_total) over (partition by i.id), 0) as part
    from public.invoices i join public.invoice_items it on it.invoice_id = i.id
    where p_basis = 'service' and i.business_id = any (p_ids) and i.status = 'draft' and i.import_reverted_at is null
      and (p_client is null or i.client_id = p_client)
  )
  select l.invoice_id, l.op_date, case when p_end then coalesce(l.end_client_id, l.client_id) else l.client_id end, l.client_id, false, l.converted
  from private.line_ops(p_ids, p_basis, p_from, p_to, p_target) l
  where p_basis <> 'cash' and (p_client is null or l.client_id = p_client)
  union all
  select o.source_id, o.op_date, o.client_id, o.client_id, false, o.converted
  from private.money_ops(p_ids, array['cash_in'], p_from, p_to, p_target) o
  where p_basis = 'cash' and (p_client is null or o.client_id = p_client)
  union all
  select s.id, s.sd, case when p_end then coalesce(s.end_client_id, s.client_id) else s.client_id end, s.client_id, true, sum(s.total * s.part * r.num / r.den)
  from drafts s
  left join lateral private.rate_on(s.org, s.cur, p_target, s.d) r on true
  where s.part is not null and (p_from is null or s.sd >= p_from) and (p_to is null or s.sd <= p_to)
  group by s.id, s.sd, 3, s.client_id
$$;

create or replace function public.get_generated(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_ids   uuid[] := private.report_scope(p);
  v_cur   text := private.report_currency(p);
  v_basis text := coalesce(private.txt(p, 'basis'), 'service');
  v_end   boolean := coalesce((p->>'by_end')::boolean, false);
  v_from  date := private.date_input(p, 'from', 'La fecha inicial');
  v_to    date := private.date_input(p, 'to', 'La fecha final');
  v_cfrom date := private.date_input(p, 'compare_from', 'La fecha inicial de la comparación');
  v_cto   date := private.date_input(p, 'compare_to', 'La fecha final de la comparación');
  v_client uuid := private.txt(p, 'client_id')::uuid;
  v_cmp   boolean := v_cfrom is not null and v_cto is not null;
  v_est   boolean := v_basis = 'service' and not v_end;
  d int; r jsonb; v_out numeric; v_prev numeric;
begin
  if v_basis not in ('service', 'issue', 'cash') then raise exception 'La base del reporte no es válida'; end if;
  if v_from > v_to then raise exception 'La fecha inicial no puede ser posterior a la final'; end if;
  select decimal_places into d from public.currencies where code = v_cur;
  r := (
    with ops as materialized (select * from private.client_ops(v_ids, v_basis, v_from, v_to, v_cur, v_client, v_end)),
    before as materialized (
      select x.client_id, round(sum(x.converted), d) as a
      from private.client_ops(v_ids, v_basis, v_cfrom, v_cto, v_cur, v_client, v_end) x where v_cmp group by x.client_id
    ), by_client as (
      select c.id, c.name, round(coalesce(sum(o.converted), 0), d) as a,
             round(coalesce(sum(o.converted) filter (where o.draft), 0), d) as dr, count(distinct o.source_id)::int as n,
             string_agg(distinct y.name, ', ') filter (where o.payer_id <> o.client_id) as via
      from ops o join public.clients c on c.id = o.client_id join public.clients y on y.id = o.payer_id group by c.id, c.name
    )
    select jsonb_build_object(
      'currency', v_cur, 'basis', v_basis,
      'total', round(coalesce(sum(b.a), 0), d)::text,
      'drafts', round(coalesce(sum(b.dr), 0), d)::text,
      'issued', round(coalesce(sum(b.a - b.dr), 0), d)::text,
      'count', (select count(distinct o.source_id)::int from ops o),
      'draft_count', (select count(distinct o.source_id)::int from ops o where o.draft),
      'missing', (select count(distinct o.source_id)::int from ops o where o.converted is null),
      'previous', case when v_cmp then (select round(sum(x.a), d)::text from before x) end,
      'clients', coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'amount', b.a::text, 'drafts', b.dr::text, 'via', b.via,
          'previous', (select round(x.a, d)::text from before x where x.client_id = b.id),
          'count', b.n, 'share', private.pct(b.a, (select sum(z.a) from by_client z))) order by b.a desc, b.name), '[]'::jsonb))
    from by_client b);
  -- Beneficio estimado = generado (con borradores) − gastos devengados del mismo período.
  if v_est then
    select coalesce(round(sum(o.converted), d), 0) into v_out from private.money_ops(v_ids, array['accrued'], v_from, v_to, v_cur) o
    where v_client is null or o.client_id = v_client;
    if v_cmp then
      select coalesce(round(sum(o.converted), d), 0) into v_prev from private.money_ops(v_ids, array['accrued'], v_cfrom, v_cto, v_cur) o
      where v_client is null or o.client_id = v_client;
    end if;
    r := r || jsonb_build_object('estimate', jsonb_build_object(
      'expense', round(v_out, d)::text, 'result', round((r->>'total')::numeric - v_out, d)::text,
      'margin', private.pct((r->>'total')::numeric - v_out, (r->>'total')::numeric),
      'previous_expense', round(v_prev, d)::text,
      'previous_result', case when v_cmp then round(coalesce((r->>'previous')::numeric, 0) - v_prev, d)::text end));
  end if;
  return r;
end $$;

-- Evolución mensual con el mismo criterio de los indicadores: en «servicio» incluye los borradores, que van también aparte.
-- Al menos 12 meses, como máximo 36. `prev_*` es el mismo mes del año anterior.
create function public.get_trend(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_ids   uuid[] := private.report_scope(p);
  v_cur   text := private.report_currency(p);
  v_basis text := coalesce(private.txt(p, 'basis'), 'service');
  v_from  date := private.date_input(p, 'from', 'La fecha inicial');
  v_to    date := private.date_input(p, 'to', 'La fecha final');
  v_client uuid := private.txt(p, 'client_id')::uuid;
  v_today date := private.today(private.txt(p, 'organization_id')::uuid);
  v_out   text := case when private.txt(p, 'basis') = 'cash' then 'cash_out' else 'accrued' end;
  v_first date; v_last date; d int;
begin
  if v_basis not in ('service', 'issue', 'cash') then raise exception 'La base del reporte no es válida'; end if;
  if v_from > v_to then raise exception 'La fecha inicial no puede ser posterior a la final'; end if;
  select decimal_places into d from public.currencies where code = v_cur;
  return (
    with ops as materialized (
      select date_trunc('month', o.op_date::timestamp)::date as m, 1 as side, o.draft, o.source_id, o.converted
      from private.client_ops(v_ids, v_basis, null, null, v_cur, v_client, false) o
      union all
      select date_trunc('month', o.op_date::timestamp)::date, 2, false, o.source_id, o.converted
      from private.money_ops(v_ids, array[v_out], null, null, v_cur) o where v_client is null or o.client_id = v_client
    ), span as (
      -- Termina en el mes en curso, o en el último con operaciones si el período elegido llega más lejos.
      select greatest(date_trunc('month', least(v_today, coalesce(v_to, v_today))::timestamp)::date,
                      coalesce((select max(m) from ops where v_to is not null and m <= v_to), '-infinity'::date)) as l,
             coalesce(v_from, (select min(m) from ops)) as f
    ), bounds as (
      select s.l, greatest(least(date_trunc('month', coalesce(s.f, s.l)::timestamp)::date, (s.l - interval '11 months')::date), (s.l - interval '35 months')::date) as f
      from span s
    ), months as (
      select g::date as m from bounds b, generate_series(b.f::timestamp, b.l::timestamp, interval '1 month') g
    ), sums as (
      select o.m, coalesce(sum(o.converted) filter (where o.side = 1), 0) as i, coalesce(sum(o.converted) filter (where o.side = 2), 0) as e,
             coalesce(sum(o.converted) filter (where o.draft), 0) as dr, count(distinct o.source_id)::int as n,
             (count(distinct o.source_id) filter (where o.converted is null))::int as x
      from ops o group by o.m
    )
    select coalesce(jsonb_agg(jsonb_build_object('month', to_char(z.m, 'YYYY-MM'),
      'income', round(coalesce(s.i, 0), d)::text, 'expense', round(coalesce(s.e, 0), d)::text, 'net', round(coalesce(s.i, 0) - coalesce(s.e, 0), d)::text,
      'drafts', round(coalesce(s.dr, 0), d)::text, 'count', coalesce(s.n, 0), 'missing', coalesce(s.x, 0),
      'prev_income', round(b.i, d)::text, 'prev_expense', round(b.e, d)::text) order by z.m), '[]'::jsonb)
    from months z left join sums s on s.m = z.m left join sums b on b.m = (z.m - interval '1 year')::date);
end $$;

drop function private.generated_ops(uuid[], date, date, text, uuid);

-- ───────────────────────── movimientos

-- Dinero que entró y salió, con su origen. Los anulados se conservan a la vista, pero nunca suman.
create function private.movements(p_in uuid[], p_out uuid[], p_target text)
returns table (kind text, id uuid, source_id uuid, op_date date, business_id uuid, client_id uuid, vendor_id uuid, category_id uuid,
               method_id uuid, description text, reference text, currency text, amount numeric, status text, void_reason text,
               converted numeric, rate numeric, rate_date date, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  with docs as (
    select 'in'::text as k, y.id, y.id as src, y.payment_date as d, y.organization_id as org, y.business_id as biz, y.client_id as cli, null::uuid as ven,
           null::uuid as cat, y.method_id as met, null::text as descr, y.reference as ref, y.currency::text as cur, y.amount as amt, y.status as st,
           y.void_reason as why, y.created_at as at
    from public.payments y where y.business_id = any (p_in) and y.import_reverted_at is null
    union all
    select 'out', x.id, e.id, x.payment_date, x.organization_id, x.business_id, e.client_id, e.vendor_id, e.category_id, x.method_id, e.description,
           x.reference, x.currency::text, x.amount, x.status, x.void_reason, x.created_at
    from public.expense_disbursements x join public.expenses e on e.id = x.expense_id
    where x.business_id = any (p_out) and e.import_reverted_at is null
  ), pairs as materialized (
    select q.org, q.cur, q.d, r.num, r.den, r.kind as fx, r.rate_date
    from (select distinct org, cur, d from docs where d is not null) q
    left join lateral private.rate_on(q.org, q.cur, p_target, q.d) r on true
  )
  select o.k, o.id, o.src, o.d, o.biz, o.cli, o.ven, o.cat, o.met, o.descr, o.ref, o.cur, o.amt, o.st, o.why,
         round(o.amt * z.num / z.den, t.decimal_places), case when z.fx <> 'same' then z.num / z.den end, z.rate_date, o.at
  from docs o
  left join pairs z on z.org = o.org and z.cur = o.cur and z.d = o.d
  join public.currencies t on t.code = p_target
$$;

create function public.list_movements(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_org  uuid := private.txt(p, 'organization_id')::uuid;
  v_bus  uuid := private.txt(p, 'business_id')::uuid;
  v_cur  text;
  v_kind text := coalesce(private.txt(p, 'kind'), 'all');
  v_from date := private.date_input(p, 'from', 'La fecha inicial');
  v_to   date := private.date_input(p, 'to', 'La fecha final');
  v_client uuid := private.txt(p, 'client_id')::uuid;
  v_q    text := private.txt(p, 'q');
  v_size int := coalesce(private.txt(p, 'page_size')::int, 25);
  v_page int := greatest(coalesce(private.txt(p, 'page')::int, 1), 1);
  v_like text; v_in uuid[]; v_out uuid[]; d int;
begin
  perform private.require_session();
  if v_size not in (10, 25, 50) then v_size := 25; end if;
  if v_kind not in ('all', 'in', 'out', 'void') then raise exception 'El tipo de movimiento no es válido'; end if;
  if v_from > v_to then raise exception 'La fecha inicial no puede ser posterior a la final'; end if;
  if v_q is not null then
    v_like := '%' || replace(replace(replace(left(v_q, 100), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  v_in := array(select b.id from public.businesses b where b.organization_id = v_org and (v_bus is null or b.id = v_bus)
                  and b.id in (select private.business_ids('payments.read')));
  v_out := array(select b.id from public.businesses b where b.organization_id = v_org and (v_bus is null or b.id = v_bus)
                   and b.id in (select private.business_ids('expenses.read')));
  if cardinality(v_in) = 0 and cardinality(v_out) = 0 then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'payments.read';
  end if;
  v_cur := private.report_currency(p);
  select decimal_places into d from public.currencies where code = v_cur;
  return (
    with named as materialized (
      select m.*, c.name as client, v.name as vendor, g.name as category, pm.name as method, cur.decimal_places as dp,
             case when m.kind = 'in' then coalesce((
               select jsonb_agg(jsonb_build_object('id', i.id, 'number', i.invoice_number, 'amount', round(a.amount_applied, ic.decimal_places)::text,
                                                   'currency', i.currency) order by i.sequence_number)
               from public.payment_allocations a join public.invoices i on i.id = a.invoice_id join public.currencies ic on ic.code = i.currency
               where a.payment_id = m.id and a.status = 'active'), '[]'::jsonb) else '[]'::jsonb end as docs
      from private.movements(v_in, v_out, v_cur) m
      join public.currencies cur on cur.code = m.currency
      left join public.clients c on c.id = m.client_id left join public.vendors v on v.id = m.vendor_id
      left join public.expense_categories g on g.id = m.category_id left join public.payment_methods pm on pm.id = m.method_id
      where (v_client is null or m.client_id = v_client)
        and (v_from is null or m.op_date >= v_from) and (v_to is null or m.op_date <= v_to)
        and case v_kind when 'in' then m.kind = 'in' and m.status = 'confirmed' when 'out' then m.kind = 'out' and m.status = 'confirmed'
                        when 'void' then m.status = 'void' else true end
    ), found as (
      select n.* from named n
      where v_like is null or n.client ilike v_like or n.vendor ilike v_like or n.category ilike v_like or n.description ilike v_like
         or n.reference ilike v_like or exists (select 1 from jsonb_array_elements(n.docs) x where x->>'number' ilike v_like)
    ), ordered as (select f.*, row_number() over (order by f.op_date desc nulls last, f.created_at desc, f.id) as ord from found f)
    select jsonb_build_object(
      'total', count(*)::int, 'page', v_page, 'page_size', v_size, 'currency', v_cur,
      'in', round(coalesce(sum(o.converted) filter (where o.kind = 'in' and o.status = 'confirmed'), 0), d)::text,
      'out', round(coalesce(sum(o.converted) filter (where o.kind = 'out' and o.status = 'confirmed'), 0), d)::text,
      'net', round(coalesce(sum(case when o.kind = 'in' then o.converted else -o.converted end) filter (where o.status = 'confirmed'), 0), d)::text,
      'missing', (count(*) filter (where o.converted is null and o.op_date is not null and o.status = 'confirmed'))::int,
      'undated', (count(*) filter (where o.op_date is null and o.status = 'confirmed'))::int,
      'items', coalesce(jsonb_agg(jsonb_build_object(
        'kind', o.kind, 'id', o.id, 'source_id', o.source_id, 'date', o.op_date, 'business_id', o.business_id, 'client', o.client, 'vendor', o.vendor,
        'category', o.category, 'method', o.method, 'description', o.description, 'reference', o.reference, 'invoices', o.docs,
        'currency', o.currency, 'amount', round(o.amount, o.dp)::text, 'converted', round(o.converted, d)::text,
        'rate', trim_scale(round(o.rate, 10))::text, 'rate_date', o.rate_date, 'status', o.status, 'void_reason', o.void_reason) order by o.ord)
        filter (where o.ord > (v_page - 1) * v_size and o.ord <= v_page * v_size), '[]'::jsonb))
    from ordered o);
end $$;

-- ───────────────────────── exportaciones

-- Filas completas para el contador, con ids, fechas, monedas originales, tasas y estados. Exige analytics.export y el
-- permiso de lectura de lo exportado, en cada negocio.
create function public.get_export(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_org  uuid := private.txt(p, 'organization_id')::uuid;
  v_bus  uuid := private.txt(p, 'business_id')::uuid;
  v_what text := private.txt(p, 'what');
  v_from date := private.date_input(p, 'from', 'La fecha inicial');
  v_to   date := private.date_input(p, 'to', 'La fecha final');
  v_client uuid := private.txt(p, 'client_id')::uuid;
  v_cap  int := 20000;
  v_cur  text; v_ids uuid[]; r jsonb; d int;
begin
  perform private.require_session();
  if v_what is null or v_what not in ('invoices', 'lines', 'payments', 'allocations', 'expenses', 'movements') then
    raise exception 'La exportación pedida no existe';
  end if;
  if v_from > v_to then raise exception 'La fecha inicial no puede ser posterior a la final'; end if;
  v_ids := array(select b.id from public.businesses b
                 where b.organization_id = v_org and (v_bus is null or b.id = v_bus)
                   and b.id in (select private.business_ids('analytics.export'))
                   and case when v_what in ('invoices', 'lines') then b.id in (select private.business_ids('invoices.read'))
                                                                      and b.id in (select private.business_ids('invoices.read_amounts'))
                            when v_what in ('payments', 'allocations') then b.id in (select private.business_ids('payments.read'))
                            when v_what = 'expenses' then b.id in (select private.business_ids('expenses.read'))
                            else b.id in (select private.business_ids('payments.read')) and b.id in (select private.business_ids('expenses.read')) end);
  if cardinality(v_ids) = 0 then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'analytics.export';
  end if;
  v_cur := private.report_currency(p);
  select decimal_places into d from public.currencies where code = v_cur;

  if v_what = 'invoices' then
    select jsonb_agg(x.j order by x.d desc nulls first, x.n desc nulls first) into r from (
      select i.issue_date as d, i.sequence_number as n, jsonb_build_object(
        'id', i.id, 'number', i.invoice_number, 'business', b.name, 'client', i.client_name, 'status', i.status, 'overdue', i.overdue,
        'issue_date', i.issue_date, 'due_date', i.due_date, 'service_from', i.service_period_start, 'service_to', i.service_period_end,
        'currency', i.currency, 'subtotal', round(f.subtotal, i.places)::text, 'discount', round(f.invoice_discount, i.places)::text,
        'tax', round(f.tax_total, i.places)::text, 'total', round(i.total, i.places)::text, 'paid', round(i.paid, i.places)::text,
        'balance', round(i.balance, i.places)::text, 'converted', round(i.total * z.num / z.den, d)::text,
        'rate', case when z.kind <> 'same' then trim_scale(round(z.num / z.den, 10))::text end, 'rate_date', z.rate_date,
        'imported', f.import_batch_id is not null) as j
      from private.invoice_rows(p, v_ids) i join public.invoices f on f.id = i.id join public.businesses b on b.id = i.business_id
      left join lateral private.rate_on(i.organization_id, i.currency, v_cur, i.issue_date) z on true
      limit v_cap) x;
  elsif v_what = 'lines' then
    select jsonb_agg(x.j order by x.d desc nulls first, x.n desc nulls first, x.s) into r from (
      select i.issue_date as d, i.sequence_number as n, it.sort_order as s, jsonb_build_object(
        'invoice_id', i.id, 'number', i.invoice_number, 'status', i.status, 'business', b.name, 'client', i.client_name, 'end_client', e.name,
        'issue_date', i.issue_date, 'service_from', coalesce(it.service_period_start, i.service_period_start),
        'service_to', coalesce(it.service_period_end, i.service_period_end), 'line', it.sort_order, 'service', it.service_name, 'type', it.item_type,
        'description', it.description, 'quantity', trim_scale(it.quantity)::text, 'price', round(it.unit_price, i.places)::text,
        'discount', round(it.line_discount, i.places)::text, 'total', round(it.line_total, i.places)::text, 'currency', i.currency,
        'delivery', it.drive_url) as j
      from private.invoice_rows(p, v_ids) i join public.businesses b on b.id = i.business_id
      join public.invoice_items it on it.invoice_id = i.id left join public.clients e on e.id = it.end_client_id
      limit v_cap) x;
  elsif v_what = 'payments' then
    select jsonb_agg(x.j order by x.d desc nulls last, x.at desc) into r from (
      select m.op_date as d, m.created_at as at, jsonb_build_object(
        'id', m.id, 'date', m.op_date, 'business', b.name, 'client', c.name, 'method', pm.name, 'reference', m.reference, 'status', m.status,
        'void_reason', m.void_reason, 'currency', m.currency, 'amount', round(m.amount, cur.decimal_places)::text,
        'applied', round(private.payment_allocated(m.id), cur.decimal_places)::text,
        'unapplied', round(case when m.status = 'confirmed' then m.amount - private.payment_allocated(m.id) else 0 end, cur.decimal_places)::text,
        'invoices', (select string_agg(i.invoice_number, ', ' order by i.sequence_number) from public.payment_allocations a
                     join public.invoices i on i.id = a.invoice_id where a.payment_id = m.id and a.status = 'active'),
        'converted', round(m.converted, d)::text, 'rate', trim_scale(round(m.rate, 10))::text, 'rate_date', m.rate_date, 'recorded_at', m.created_at) as j
      from private.movements(v_ids, '{}', v_cur) m join public.businesses b on b.id = m.business_id join public.clients c on c.id = m.client_id
      join public.currencies cur on cur.code = m.currency left join public.payment_methods pm on pm.id = m.method_id
      where (v_client is null or m.client_id = v_client) and (v_from is null or m.op_date >= v_from) and (v_to is null or m.op_date <= v_to)
      limit v_cap) x;
  elsif v_what = 'allocations' then
    select jsonb_agg(x.j order by x.d desc nulls last, x.at desc) into r from (
      select y.payment_date as d, a.created_at as at, jsonb_build_object(
        'id', a.id, 'payment_id', y.id, 'date', y.payment_date, 'business', b.name, 'client', c.name, 'invoice_id', i.id, 'number', i.invoice_number,
        'payment_currency', y.currency, 'amount_from_payment', round(a.amount_from_payment, pc.decimal_places)::text,
        'invoice_currency', i.currency, 'amount_applied', round(a.amount_applied, ic.decimal_places)::text,
        'rate', trim_scale(a.rate_used)::text, 'status', a.status, 'reverse_reason', a.reverse_reason, 'reversed_at', a.reversed_at,
        'recorded_at', a.created_at) as j
      from public.payment_allocations a join public.payments y on y.id = a.payment_id join public.invoices i on i.id = a.invoice_id
      join public.businesses b on b.id = a.business_id join public.clients c on c.id = i.client_id
      join public.currencies pc on pc.code = y.currency join public.currencies ic on ic.code = i.currency
      where a.business_id = any (v_ids) and y.import_reverted_at is null and (v_client is null or i.client_id = v_client)
        and (v_from is null or y.payment_date >= v_from) and (v_to is null or y.payment_date <= v_to)
      limit v_cap) x;
  elsif v_what = 'expenses' then
    select jsonb_agg(x.j order by x.d desc, x.at desc) into r from (
      select e.expense_date as d, e.created_at as at, jsonb_build_object(
        'id', e.id, 'date', e.expense_date, 'due_date', e.due_date, 'business', b.name, 'description', e.description, 'category', g.name,
        'cost_type', e.cost_type, 'vendor', v.name, 'client', c.name, 'status', e.status, 'void_reason', e.void_reason, 'currency', e.currency,
        'amount', round(e.amount, cur.decimal_places)::text, 'paid', round(q.paid, cur.decimal_places)::text,
        'pending', round(case when e.status = 'active' then e.amount - q.paid else 0 end, cur.decimal_places)::text,
        'converted', round(e.amount * z.num / z.den, d)::text,
        'rate', case when z.kind <> 'same' then trim_scale(round(z.num / z.den, 10))::text end, 'rate_date', z.rate_date, 'recorded_at', e.created_at) as j
      from public.expenses e join public.businesses b on b.id = e.business_id join public.expense_categories g on g.id = e.category_id
      join public.currencies cur on cur.code = e.currency cross join lateral (select private.expense_disbursed(e.id) as paid) q
      left join public.vendors v on v.id = e.vendor_id left join public.clients c on c.id = e.client_id
      left join lateral private.rate_on(e.organization_id, e.currency::text, v_cur, e.expense_date) z on true
      where e.business_id = any (v_ids) and e.import_reverted_at is null and (v_client is null or e.client_id = v_client)
        and (v_from is null or e.expense_date >= v_from) and (v_to is null or e.expense_date <= v_to)
      limit v_cap) x;
  else
    select jsonb_agg(x.j order by x.d desc nulls last, x.at desc) into r from (
      select m.op_date as d, m.created_at as at, jsonb_build_object(
        'id', m.id, 'kind', m.kind, 'date', m.op_date, 'business', b.name, 'source_id', m.source_id, 'party', coalesce(case when m.kind = 'in' then c.name end, v.name),
        'description', coalesce(m.description, (select string_agg(i.invoice_number, ', ' order by i.sequence_number) from public.payment_allocations a
                                                join public.invoices i on i.id = a.invoice_id where a.payment_id = m.id and a.status = 'active')),
        'category', g.name, 'method', pm.name, 'reference', m.reference, 'status', m.status, 'void_reason', m.void_reason, 'currency', m.currency,
        'amount', round(m.amount, cur.decimal_places)::text, 'converted', round(m.converted, d)::text, 'rate', trim_scale(round(m.rate, 10))::text,
        'rate_date', m.rate_date, 'recorded_at', m.created_at) as j
      from private.movements(v_ids, v_ids, v_cur) m join public.businesses b on b.id = m.business_id join public.currencies cur on cur.code = m.currency
      left join public.clients c on c.id = m.client_id left join public.vendors v on v.id = m.vendor_id
      left join public.expense_categories g on g.id = m.category_id left join public.payment_methods pm on pm.id = m.method_id
      where (v_client is null or m.client_id = v_client) and (v_from is null or m.op_date >= v_from) and (v_to is null or m.op_date <= v_to)
      limit v_cap) x;
  end if;
  return jsonb_build_object('what', v_what, 'currency', v_cur, 'capped', coalesce(jsonb_array_length(r), 0) >= v_cap, 'rows', coalesce(r, '[]'::jsonb));
end $$;

-- ───────────────────────── entregas por cliente

-- Las mismas líneas de siempre, además filtrables por cliente (quien paga o cliente final) y por enlace de entrega.
create or replace function public.list_deliverables(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_org   uuid := private.txt(p, 'organization_id')::uuid;
  v_bus   uuid := private.txt(p, 'business_id')::uuid;
  v_client uuid := private.txt(p, 'client_id')::uuid;
  v_links boolean := coalesce((p->>'with_link')::boolean, false);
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
    select it.id, it.business_id, i.id as invoice_id, i.invoice_number, i.status,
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
      and i.import_reverted_at is null
      and (v_client is null or i.client_id = v_client or it.end_client_id = v_client) and (not v_links or it.drive_url is not null)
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

-- ───────────────────────── permisos de ejecución

revoke execute on function
  private.invoice_rows(jsonb, uuid[]), private.invoice_scope(jsonb), private.client_ops(uuid[], text, date, date, text, uuid, boolean),
  private.movements(uuid[], uuid[], text), public.list_years(uuid), public.get_trend(jsonb), public.list_movements(jsonb), public.get_export(jsonb)
from public, anon, authenticated;
grant execute on function public.list_years(uuid), public.get_trend(jsonb), public.list_movements(jsonb), public.get_export(jsonb) to authenticated;
