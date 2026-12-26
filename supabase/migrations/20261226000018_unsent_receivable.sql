-- Un borrador es trabajo hecho que falta enviar: cuenta en «Por cobrar» por su total (D-087).
-- Solo redefine lecturas: ninguna tabla ni registro cambia. Facturado sigue siendo solo lo emitido, y un borrador nunca está vencido.

-- El saldo de un borrador es su total: no admite cobros hasta que se emite.
create or replace function private.invoice_rows(p jsonb, p_ids uuid[])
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
    select b.*, case b.status when 'issued' then b.total - b.applied when 'draft' then b.total else 0 end as bal from base b
  )
  select d.id, d.organization_id, d.business_id, d.client_id, d.cname, d.invoice_number, d.sequence_number::bigint, d.status,
         d.issue_date, d.due_date, d.service_period_start, d.service_period_end, d.currency::text, d.dp, d.total, d.applied, d.bal,
         coalesce(d.status = 'issued' and d.bal > 0 and d.due_date < v_today, false), d.gd, d.created_at
  from derived d
  where ((v_from is null and v_to is null and v_field <> 'payment')
         or (d.gd is not null and (v_from is null or d.gd >= v_from) and (v_to is null or d.gd <= v_to)))
    and case v_status
          when 'draft' then d.status = 'draft'
          when 'void' then d.status = 'void'
          when 'pending' then d.bal > 0
          when 'overdue' then d.status = 'issued' and d.bal > 0 and d.due_date < v_today
          when 'paid' then d.status = 'issued' and d.bal = 0
          else true
        end;
end $$;

-- Los borradores entran sin número (ref nulo), sin vencimiento y sin antigüedad.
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
    select 'receivable', i.id, i.organization_id, i.business_id, i.client_id, null, null, least(coalesce(i.issue_date, p_date), p_date), null,
           i.currency::text, i.total, i.total
    from public.invoices i
    where i.business_id = any (p_ids) and i.status = 'draft' and i.import_reverted_at is null
      and (coalesce(i.issue_date, i.created_at::date) <= p_date or p_date >= private.today(i.organization_id))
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
         round(o.bal * pairs.num / pairs.den, t.decimal_places), case when o.ref is null then 0 else p_date - coalesce(o.due, o.d) end,
         case when o.ref is null or o.due >= p_date then 'current'
              when p_date - coalesce(o.due, o.d) <= 30 then '0-30' when p_date - coalesce(o.due, o.d) <= 60 then '31-60'
              when p_date - coalesce(o.due, o.d) <= 90 then '61-90' else '90+' end
  from open o
  join pairs on pairs.org = o.org and pairs.cur = o.cur and pairs.d = o.d
  join public.currencies t on t.code = p_target
$$;
