-- Fase 7 · Analítica. Todas las cifras salen de private.money_ops (Fase 6) y private.open_items: una tarjeta, su
-- gráfico, su detalle y su CSV suman lo mismo (X16). Servicio, emisión y caja nunca se mezclan (FINANCIAL_RULES §5).

-- ───────────────────────── núcleo

-- Saldos por cobrar y por pagar a una fecha: solo cuentan los pagos con fecha ≤ p_date (FINANCIAL_RULES §6).
-- Se convierten con la tasa del documento, igual que el documento (D-055).
create function private.open_items(p_ids uuid[], p_date date, p_target text)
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
                                 and p.payment_date <= p_date), 0) as bal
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

-- Líneas de factura con su parte del total de la factura (descuento e impuestos incluidos), en su moneda y convertida.
-- La suma por factura es exactamente su total. p_basis: service (fin del período) o issue (emisión).
create function private.line_ops(p_ids uuid[], p_basis text, p_from date, p_to date, p_target text)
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
           inv.business_id, inv.client_id, it.end_client_id, it.service_id, it.service_name, it.unit, it.quantity,
           inv.currency, inv.amount, inv.converted, inv.dp, inv.dt,
           sum(it.line_total) over w as hi, sum(it.line_total) over w - it.line_total as lo,
           nullif(sum(it.line_total) over (partition by inv.source_id), 0) as whole
    from inv join public.invoice_items it on it.invoice_id = inv.source_id
    window w as (partition by inv.source_id order by it.sort_order)
  )
  select l.source_id, l.d, l.business_id, l.client_id, l.end_client_id, l.service_id, l.service_name, l.unit, l.quantity, l.currency,
         coalesce(round(l.amount * l.hi / l.whole, l.dp) - round(l.amount * l.lo / l.whole, l.dp), 0),
         case when l.converted is not null
              then coalesce(round(l.converted * l.hi / l.whole, l.dt) - round(l.converted * l.lo / l.whole, l.dt), 0) end
  from lines l
  where (p_from is null or l.d >= p_from) and (p_to is null or l.d <= p_to)
$$;

-- Porcentaje de p_part sobre p_whole con un decimal; null si no se puede calcular.
create function private.pct(p_part numeric, p_whole numeric) returns text
language sql immutable set search_path = ''
as $$ select case when p_whole > 0 then round(p_part * 100 / p_whole, 1)::text end $$;

-- Cifras de un período. p_client limita ingresos a ese cliente y gastos a los directos de ese cliente.
create function private.period_metrics(p_ids uuid[], p_from date, p_to date, p_target text, p_client uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  with ops as materialized (
    select o.*, coalesce(e.cost_type, '') as cost_type
    from private.money_ops(p_ids, array['service', 'issue', 'cash_in', 'accrued', 'cash_out'], p_from, p_to, p_target) o
    left join public.expenses e on e.id = o.source_id and o.kind in ('accrued', 'cash_out')
    where p_client is null or o.client_id = p_client
  ), t as (select decimal_places as d from public.currencies where code = p_target
  ), k as (
    select coalesce(sum(converted) filter (where kind = 'service'), 0) as service,
           coalesce(sum(converted) filter (where kind = 'issue'), 0) as issue,
           coalesce(sum(converted) filter (where kind = 'cash_in'), 0) as cash_in,
           coalesce(sum(converted) filter (where kind = 'accrued'), 0) as accrued,
           coalesce(sum(converted) filter (where kind = 'accrued' and cost_type = 'direct'), 0) as direct,
           coalesce(sum(converted) filter (where kind = 'cash_out'), 0) as cash_out,
           count(distinct source_id) filter (where kind = 'service') as n_service,
           count(*) filter (where kind = 'issue') as n_issue,
           count(*) filter (where kind = 'issue' and converted is not null) as n_issue_conv,
           count(*) filter (where kind = 'cash_in') as n_cash_in,
           count(*) filter (where kind = 'accrued') as n_accrued,
           count(*) filter (where kind = 'cash_out') as n_cash_out,
           count(distinct source_id) filter (where kind = 'service' and no_period) as no_period,
           count(distinct source_id) filter (where kind = 'service' and converted is null) as m_service,
           count(*) filter (where kind = 'issue' and converted is null) as m_issue,
           count(*) filter (where kind = 'cash_in' and converted is null) as m_cash_in,
           count(*) filter (where kind = 'accrued' and converted is null) as m_accrued,
           count(*) filter (where kind = 'cash_out' and converted is null) as m_cash_out
    from ops
  )
  select jsonb_build_object(
    'servicio', jsonb_build_object('income', round(k.service, t.d)::text, 'expense', round(k.accrued, t.d)::text,
      'result', round(k.service - k.accrued, t.d)::text, 'margin', private.pct(k.service - k.accrued, k.service),
      'gross_margin', private.pct(k.service - k.direct, k.service), 'income_count', k.n_service, 'expense_count', k.n_accrued,
      'missing', k.m_service + k.m_accrued),
    'emision', jsonb_build_object('income', round(k.issue, t.d)::text, 'expense', round(k.accrued, t.d)::text,
      'result', round(k.issue - k.accrued, t.d)::text, 'margin', private.pct(k.issue - k.accrued, k.issue),
      'gross_margin', private.pct(k.issue - k.direct, k.issue), 'income_count', k.n_issue, 'expense_count', k.n_accrued,
      'missing', k.m_issue + k.m_accrued),
    'caja', jsonb_build_object('income', round(k.cash_in, t.d)::text, 'expense', round(k.cash_out, t.d)::text,
      'result', round(k.cash_in - k.cash_out, t.d)::text, 'margin', private.pct(k.cash_in - k.cash_out, k.cash_in),
      'gross_margin', null, 'income_count', k.n_cash_in, 'expense_count', k.n_cash_out, 'missing', k.m_cash_in + k.m_cash_out),
    'no_period', k.no_period,
    'ticket', case when k.n_issue_conv > 0 then round(k.issue / k.n_issue_conv, t.d)::text end)
  from k, t
$$;

-- ───────────────────────── reporte

-- Un solo viaje para el Resumen y para Analítica. basis: service | issue | cash.
-- sections: metrics, series, categories, businesses, clients, services, open, collection, recent.
create function public.get_analytics(p jsonb) returns jsonb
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
  r := jsonb_build_object('currency', v_cur, 'decimals', d, 'from', v_from, 'to', v_to, 'basis', v_basis, 'at', v_at);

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
            having sum(a.amount_applied) = i.total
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

-- Detalle de una cifra (y su CSV): las mismas operaciones que la componen, con la tasa de cada una.
-- kind: service | issue | cash_in | accrued | cash_out | receivable | payable. Con export exige analytics.export (X17).
create function public.get_report_rows(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_ids  uuid[] := private.report_scope(p);
  v_org  uuid := private.txt(p, 'organization_id')::uuid;
  v_cur  text := private.report_currency(p);
  v_kind text := private.txt(p, 'kind');
  v_from date := private.date_input(p, 'from', 'La fecha inicial');
  v_to   date := private.date_input(p, 'to', 'La fecha final');
  v_client uuid := private.txt(p, 'client_id')::uuid;
  v_cat  uuid := private.txt(p, 'category_id')::uuid;
  v_exp  boolean := coalesce((p->>'export')::boolean, false);
  v_size int := case when v_exp then 10000 else 50 end;
  v_page int := case when v_exp then 1 else greatest(coalesce(private.txt(p, 'page')::int, 1), 1) end;
  v_at   date;
  v_cat_name text;
  d      int;
begin
  if v_kind is null or v_kind not in ('service', 'issue', 'cash_in', 'accrued', 'cash_out', 'receivable', 'payable') then
    raise exception 'El detalle pedido no es válido';
  end if;
  if v_from > v_to then raise exception 'La fecha inicial no puede ser posterior a la final'; end if;
  if v_exp then
    v_ids := array(select x from unnest(v_ids) x where x in (select private.business_ids('analytics.export')));
    if cardinality(v_ids) = 0 then
      raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'analytics.export';
    end if;
  end if;
  select decimal_places into d from public.currencies where code = v_cur;
  v_at := least(private.today(v_org), coalesce(v_to, private.today(v_org)));
  select name into v_cat_name from public.expense_categories where id = v_cat;

  return (
    with ops as materialized (
      select o.kind, o.source_id, o.op_date, null::date as due_date, o.business_id, o.client_id, o.category_id, o.ref, o.currency,
             o.amount, o.converted, o.rate, o.rate_date, o.fx_kind, o.no_period
      from private.money_ops(v_ids, array[v_kind], v_from, v_to, v_cur) o where v_kind not in ('receivable', 'payable')
      union all
      select x.kind, x.source_id, x.doc_date, x.due_date, x.business_id, x.client_id, x.category_id, x.ref, x.currency,
             x.balance, x.converted, null, null, null, false
      from private.open_items(v_ids, v_at, v_cur) x where x.kind = v_kind
    ), named as (
      select o.*, b.name as business_name, c.name as client_name, g.name as category_name, cur.decimal_places as dp
      from ops o join public.businesses b on b.id = o.business_id join public.currencies cur on cur.code = o.currency
      left join public.clients c on c.id = o.client_id left join public.expense_categories g on g.id = o.category_id
      where (v_client is null or o.client_id = v_client)
        and (v_cat is null or o.category_id = v_cat or g.name = v_cat_name)
    ), ordered as (select n.*, row_number() over (order by n.op_date desc, n.ref, n.source_id) as ord from named n)
    select jsonb_build_object(
      'kind', v_kind, 'currency', v_cur, 'at', v_at, 'page', v_page, 'page_size', v_size, 'total', count(*)::int,
      'converted', round(coalesce(sum(o.converted), 0), d)::text, 'missing', (count(*) filter (where o.converted is null))::int,
      'by_currency', (select coalesce(jsonb_agg(jsonb_build_object('currency', s.currency, 'amount', s.a, 'count', s.n) order by s.currency), '[]'::jsonb)
                      from (select currency, round(sum(amount), max(dp))::text as a, count(*)::int as n from ordered group by currency) s),
      'rows', coalesce(jsonb_agg(jsonb_build_object(
        'kind', o.kind, 'source_id', o.source_id, 'date', o.op_date, 'due_date', o.due_date, 'business', o.business_name, 'client', o.client_name,
        'category', o.category_name, 'ref', o.ref, 'currency', o.currency, 'amount', round(o.amount, o.dp)::text,
        'converted', round(o.converted, d)::text,
        'rate', case when o.fx_kind <> 'same' then trim_scale(round(o.rate, 10))::text end, 'rate_date', o.rate_date,
        'no_period', o.no_period) order by o.ord) filter (where o.ord > (v_page - 1) * v_size and o.ord <= v_page * v_size), '[]'::jsonb))
    from ordered o);
end $$;

-- ───────────────────────── permisos de ejecución

revoke execute on function
  private.open_items(uuid[], date, text), private.line_ops(uuid[], text, date, date, text), private.pct(numeric, numeric),
  private.period_metrics(uuid[], date, date, text, uuid), public.get_analytics(jsonb), public.get_report_rows(jsonb)
from public, anon, authenticated;

grant execute on function public.get_analytics(jsonb), public.get_report_rows(jsonb) to authenticated;
