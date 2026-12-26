-- Fase 6 · Monedas: tasa aplicable a una fecha, consolidación trazable, diferencias de cambio y pagos de gastos
-- en otra moneda. Reglas: FINANCIAL_RULES §7; decisiones: D-054 a D-057.
-- Ninguna conversión se guarda sobre la operación: el importe y la moneda originales no cambian nunca.

-- ───────────────────────── tasas

-- Una tasa se corrige una sola vez; la corrección se corrige a su vez. Así el historial es una cadena, no un árbol.
create unique index exchange_rates_one_override on public.exchange_rates (overrides_id) where overrides_id is not null;

-- Tasas vigentes de una organización (las sustituidas quedan solo en el historial).
create function private.usable_rates(p_org uuid) returns setof public.exchange_rates
language sql stable security definer set search_path = ''
as $$
  select r.* from public.exchange_rates r
  where r.organization_id = p_org
    and not exists (select 1 from public.exchange_rates o where o.overrides_id = r.id)
$$;

-- Tasa de un par en una fecha: la más reciente con effective_date ≤ fecha, en cualquiera de los dos sentidos.
-- A igual fecha gana la directa. num/den evita redondear 1/tasa antes de tiempo.
create function private.rate_step(p_org uuid, p_from text, p_to text, p_date date)
returns table (num numeric, den numeric, derived boolean, rate_date date, rate_id uuid)
language sql stable security definer set search_path = ''
as $$
  select case when r.base = p_from then r.rate else 1 end,
         case when r.base = p_from then 1 else r.rate end,
         r.base <> p_from, r.effective_date, r.id
  from private.usable_rates(p_org) r
  where ((r.base = p_from and r.quote = p_to) or (r.base = p_to and r.quote = p_from))
    and r.effective_date <= p_date
  order by r.effective_date desc, (r.base = p_from) desc, r.created_at desc
  limit 1
$$;

-- Tasa para convertir p_from → p_to en una fecha. Sin tasa no devuelve ninguna fila: quien llama la informa (X14).
-- kind: same (misma moneda) · direct · derived (par inverso) · crossed (a través del USD).
create function private.rate_on(p_org uuid, p_from text, p_to text, p_date date)
returns table (num numeric, den numeric, kind text, rate_date date, rate_ids uuid[])
language plpgsql stable security definer set search_path = ''
as $$
declare a record; b record;
begin
  if p_from = p_to then
    return query select 1::numeric, 1::numeric, 'same', null::date, '{}'::uuid[];
    return;
  end if;
  select * into a from private.rate_step(p_org, p_from, p_to, p_date);
  if a.rate_id is not null then
    return query select a.num, a.den, case when a.derived then 'derived' else 'direct' end, a.rate_date, array[a.rate_id];
    return;
  end if;
  if p_from = 'USD' or p_to = 'USD' then return; end if;
  select * into a from private.rate_step(p_org, p_from, 'USD', p_date);
  select * into b from private.rate_step(p_org, 'USD', p_to, p_date);
  if a.rate_id is null or b.rate_id is null then return; end if;
  -- La fecha de un cruce es la de su tasa más antigua: es la que decide si está desactualizado.
  return query select a.num * b.num, a.den * b.den, 'crossed', least(a.rate_date, b.rate_date), array[a.rate_id, b.rate_id];
end $$;

-- Tasa explícita de una operación en otra moneda: una registrada o una escrita a mano (que queda registrada).
-- Devuelve una fila vacía si no se indicó ninguna: nunca se elige una por defecto (X11).
create function private.explicit_rate(p_business uuid, p_org uuid, p jsonb, p_from text, p_to text, p_date date, p_note text)
returns public.exchange_rates
language plpgsql security definer set search_path = ''
as $$
declare r public.exchange_rates; v_rate numeric; v_base text;
begin
  if private.txt(p, 'exchange_rate_id') is not null then
    select * into r from public.exchange_rates
    where id = private.txt(p, 'exchange_rate_id')::uuid and organization_id = p_org
      and ((base = p_from and quote = p_to) or (base = p_to and quote = p_from));
    if r.id is null then raise exception 'La tasa elegida no corresponde a % y %', p_from, p_to; end if;
  elsif private.txt(p, 'rate') is not null then
    perform private.require_permission(p_business, 'fx.override');
    v_rate := private.decimal_input(p, 'rate', 10, 'La tasa');
    v_base := upper(coalesce(private.txt(p, 'rate_base'), p_to));
    if v_rate is null or v_rate <= 0 then raise exception 'La tasa tiene que ser mayor que cero'; end if;
    if v_base not in (p_from, p_to) then raise exception 'La tasa no corresponde a % y %', p_from, p_to; end if;
    insert into public.exchange_rates (organization_id, base, quote, rate, effective_date, source, note, created_by)
    values (p_org, v_base, case when v_base = p_from then p_to else p_from end, v_rate, p_date, 'manual', p_note, auth.uid())
    returning * into r;
  end if;
  return r;
end $$;

-- Tasas que un formulario puede proponer: las vigentes más recientes. Quien registra elige (X11).
create function private.rate_options(p_org uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'base', r.base, 'quote', r.quote, 'rate', trim_scale(r.rate)::text,
                                               'effective_date', r.effective_date, 'source', r.source)
                            order by r.effective_date desc, r.created_at desc), '[]'::jsonb)
  from (select * from private.usable_rates(p_org) x order by x.effective_date desc, x.created_at desc limit 200) r
$$;

-- ───────────────────────── pagar un gasto en otra moneda (cierra D-030)

-- amount y currency son lo que salió de caja; amount_applied es lo que salda del gasto, en la moneda del gasto.
alter table public.expense_disbursements
  add column amount_applied   numeric(18,4),
  add column exchange_rate_id uuid references public.exchange_rates(id) on delete restrict,
  add column rate_used        numeric(20,10) check (rate_used > 0);  -- 1 moneda del pago = rate_used moneda del gasto

-- Hasta aquí todo desembolso iba en la moneda del gasto: lo aplicado es lo pagado. Es un relleno de columna nueva.
alter table public.expense_disbursements disable trigger user;
update public.expense_disbursements set amount_applied = amount;
alter table public.expense_disbursements enable trigger user;

alter table public.expense_disbursements
  alter column amount_applied set not null,
  add check (amount_applied > 0),
  add check ((exchange_rate_id is null) = (rate_used is null)),
  add check (exchange_rate_id is not null or amount = amount_applied);
create index expense_disbursements_rate on public.expense_disbursements (exchange_rate_id) where exchange_rate_id is not null;
create index payment_allocations_rate on public.payment_allocations (exchange_rate_id) where exchange_rate_id is not null;

create or replace function private.expense_disbursed(p_expense uuid) returns numeric
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(amount_applied), 0)::numeric(18,4)
  from public.expense_disbursements where expense_id = p_expense and status = 'confirmed'
$$;

-- Segunda defensa (X13): lo aplicado nunca supera el gasto; en otra moneda hace falta tasa y en la misma sobra.
create or replace function private.check_disbursement() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare e public.expenses;
begin
  select * into e from public.expenses where id = new.expense_id;
  if tg_op = 'INSERT' then
    if e.status <> 'active' then raise exception 'Solo se paga un gasto confirmado'; end if;
    if (new.currency <> e.currency) <> (new.exchange_rate_id is not null) then
      raise exception 'Un pago en otra moneda lleva una tasa, y en la misma moneda no';
    end if;
  end if;
  if private.expense_disbursed(e.id) > e.amount then
    raise exception 'Lo desembolsado supera el importe del gasto';
  end if;
  return null;
end $$;

create or replace function private.add_disbursement(e public.expenses, p jsonb, p_key uuid) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_cur text := upper(coalesce(private.txt(p, 'currency'), e.currency));
  v_d int; v_de int; v_amount numeric; v_applied numeric; v_used numeric; v_date date; v_method uuid;
  v_id uuid := gen_random_uuid(); v_paid numeric; r public.exchange_rates;
begin
  perform private.require_permission(e.business_id, 'expenses.disburse');
  if e.status <> 'active' then
    raise exception '%', case e.status when 'void' then 'Este gasto está anulado'
                                       else 'Confirma el gasto antes de registrar su pago' end;
  end if;
  select decimal_places into v_d from public.currencies where code = v_cur and (active or v_cur = e.currency);
  if v_d is null then raise exception 'La moneda del pago no está activa'; end if;
  select decimal_places into v_de from public.currencies where code = e.currency;
  v_amount := private.decimal_input(p, 'amount', v_d, 'El importe pagado');
  if v_amount is null or v_amount <= 0 then raise exception 'El importe pagado tiene que ser mayor que cero'; end if;
  v_date := private.date_input(p, 'payment_date', 'La fecha del pago');
  if v_date is null then raise exception 'Indica la fecha del pago'; end if;
  if v_date > private.today(e.organization_id) then raise exception 'La fecha del pago no puede ser futura'; end if;

  if v_cur = e.currency then
    v_applied := v_amount;
  else
    r := private.explicit_rate(e.business_id, e.organization_id, p, v_cur, e.currency, v_date, 'Tasa usada al pagar un gasto');
    if r.id is null then
      raise exception 'El gasto está en % y el pago en %: indica la tasa', e.currency, v_cur;
    end if;
    if r.base = v_cur then
      v_used := r.rate; v_applied := round(v_amount * r.rate, v_de);
    else
      v_used := round(1 / r.rate, 10); v_applied := round(v_amount / r.rate, v_de);
    end if;
    if v_applied <= 0 then raise exception 'Con esa tasa el pago no salda nada del gasto'; end if;
  end if;

  v_paid := private.expense_disbursed(e.id);
  if v_paid + v_applied > e.amount then
    raise exception 'Solo quedan % % por pagar de este gasto', round(e.amount - v_paid, v_de), e.currency;
  end if;
  v_method := private.txt(p, 'method_id')::uuid;
  if v_method is not null and not exists (select 1 from public.payment_methods where id = v_method and business_id = e.business_id) then
    raise exception 'El método de pago no es de este negocio';
  end if;
  insert into public.expense_disbursements (id, organization_id, business_id, expense_id, amount, currency, amount_applied,
                                            exchange_rate_id, rate_used, payment_date, method_id, reference, receipt_path,
                                            idempotency_key, created_by)
  values (v_id, e.organization_id, e.business_id, e.id, v_amount, v_cur, v_applied, r.id, v_used, v_date, v_method,
          left(private.txt(p, 'reference'), 120), private.receipt_path_input(p, e.business_id, 'expenses'), p_key, auth.uid());
  return v_id;
end $$;

-- ───────────────────────── funciones que ya existían (mismo cuerpo salvo lo indicado)

-- La tasa explícita se resuelve en private.explicit_rate, compartida con los pagos de gastos.
create or replace function private.apply_allocations(pay public.payments, p_items jsonb) returns int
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
      r := private.explicit_rate(pay.business_id, pay.organization_id, it, pay.currency, inv.currency, pay.payment_date,
                                 'Tasa usada al asignar un cobro');
      if r.id is null then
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

-- Una corrección conserva la fecha de la tasa que sustituye, y cada tasa se corrige una sola vez.
create or replace function public.set_exchange_rate(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_org uuid := private.txt(p, 'organization_id')::uuid;
  v_base text := upper(private.txt(p, 'base')); v_quote text := upper(private.txt(p, 'quote'));
  v_rate numeric := private.txt(p, 'rate')::numeric; v_date date := private.txt(p, 'effective_date')::date;
  v_over uuid := private.txt(p, 'overrides_id')::uuid; v_id uuid;
begin
  perform private.require_session();
  if v_org is null or v_org not in (select private.org_ids_with('fx.override')) then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'fx.override';
  end if;
  if v_base is null or v_quote is null or v_base = v_quote then raise exception 'Elige dos monedas distintas'; end if;
  if not exists (select 1 from public.currencies where code = v_base and active)
     or not exists (select 1 from public.currencies where code = v_quote and active) then
    raise exception 'Las dos monedas deben estar activas';
  end if;
  if v_rate is null or v_rate <= 0 then raise exception 'La tasa tiene que ser mayor que cero'; end if;
  if v_date is null then raise exception 'Falta la fecha efectiva'; end if;
  if v_date > private.today(v_org) then raise exception 'La fecha efectiva no puede estar en el futuro'; end if;
  if v_over is not null and not exists (
      select 1 from public.exchange_rates where id = v_over and organization_id = v_org and base = v_base and quote = v_quote) then
    raise exception 'La tasa que quieres sobrescribir no corresponde a este par de monedas';
  end if;
  if v_over is not null and v_date <> (select effective_date from public.exchange_rates where id = v_over) then
    raise exception 'La corrección conserva la fecha de la tasa que sustituye. Para otra fecha, registra una tasa nueva';
  end if;
  if exists (select 1 from public.exchange_rates where overrides_id = v_over) then
    raise exception 'Esa tasa ya fue sustituida: corrige la más reciente';
  end if;

  insert into public.exchange_rates (organization_id, base, quote, rate, effective_date, source, overrides_id, note, created_by)
  values (v_org, v_base, v_quote, round(v_rate, 10), v_date, 'manual', v_over, private.txt(p, 'note'), auth.uid())
  returning id into v_id;
  return (select to_jsonb(r) from public.exchange_rates r where r.id = v_id);
end $$;

-- rates: todas las vigentes, para proponer la de la fecha del cobro y no la de hoy.
create or replace function public.get_payment_options(p_business uuid) returns jsonb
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
    -- El formulario propone la de la fecha del cobro, pero la persona la elige.
    'rates', case when private.has_permission(b.id, 'fx.read') then private.rate_options(b.organization_id) else '[]'::jsonb end,
    'can', jsonb_build_object('allocate', private.has_permission(b.id, 'payments.allocate'),
                              'manual_rate', private.has_permission(b.id, 'fx.override')));
end $$;

-- Añade las tasas para pagar en otra moneda.
create or replace function public.get_expense_options(p_business uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare b public.businesses;
begin
  perform private.require_permission(p_business, 'expenses.read');
  select * into b from public.businesses where id = p_business;
  return jsonb_build_object(
    'business', jsonb_build_object('id', b.id, 'name', b.name, 'slug', b.slug, 'base_currency', b.base_currency,
                                   'organization_id', b.organization_id, 'active', b.active),
    'today', private.today(b.organization_id),
    'currencies', (select coalesce(jsonb_agg(jsonb_build_object('code', c.code, 'name', c.name, 'symbol', c.symbol,
                                                                'decimals', c.decimal_places) order by c.sort_order), '[]'::jsonb)
                   from public.currencies c where c.active),
    'categories', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'cost_type', c.cost_type,
                                                                'system_key', c.system_key) order by c.sort_order, c.name), '[]'::jsonb)
                   from public.expense_categories c where c.business_id = b.id and c.active),
    'vendors', (select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'name', v.name) order by lower(v.name)), '[]'::jsonb)
                from public.vendors v where v.business_id = b.id and v.active),
    'methods', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'kind', m.kind)
                                          order by m.sort_order, m.name), '[]'::jsonb)
                from public.payment_methods m where m.business_id = b.id and m.active),
    'clients', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) order by lower(c.name)), '[]'::jsonb)
                from public.business_clients bc join public.clients c on c.id = bc.client_id
                where bc.business_id = b.id and c.status = 'active'),
    'rates', case when private.has_permission(b.id, 'fx.read') then private.rate_options(b.organization_id) else '[]'::jsonb end,
    'can', jsonb_build_object('manual_rate', private.has_permission(b.id, 'fx.override'),
                              'write', private.has_permission(b.id, 'expenses.write'),
                              'disburse', private.has_permission(b.id, 'expenses.disburse'),
                              'void', private.has_permission(b.id, 'expenses.void')));
end $$;

-- Cada pago muestra su moneda, lo que salda del gasto y la tasa usada.
create or replace function public.get_expense(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare e public.expenses; d int; v_paid numeric; v_state text;
begin
  perform private.require_session();
  select * into e from public.expenses where id = p_id;
  if e.id is null or not private.has_permission(e.business_id, 'expenses.read') then
    raise exception 'Ese gasto no existe o no tienes acceso' using errcode = '42501';
  end if;
  select decimal_places into d from public.currencies where code = e.currency;
  v_paid := private.expense_disbursed(e.id);
  v_state := private.expense_state(e, v_paid);
  return jsonb_build_object(
    'id', e.id, 'organization_id', e.organization_id, 'business_id', e.business_id,
    'description', e.description, 'category_id', e.category_id,
    'category_name', (select name from public.expense_categories where id = e.category_id),
    'cost_type', e.cost_type, 'vendor_id', e.vendor_id,
    'vendor_name', (select name from public.vendors where id = e.vendor_id),
    'client_id', e.client_id, 'client_name', (select name from public.clients where id = e.client_id),
    'amount', round(e.amount, d)::text, 'currency', e.currency, 'decimals', d,
    'paid', round(v_paid, d)::text,
    'pending', round(case when e.status = 'active' then e.amount - v_paid else 0 end, d)::text,
    'expense_date', e.expense_date, 'due_date', e.due_date, 'status', e.status, 'state', v_state,
    'notes', e.notes, 'has_receipt', e.receipt_path is not null,
    'recurrence_id', e.recurrence_id, 'related_payment_id', e.related_payment_id,
    'created_at', e.created_at, 'reviewed_at', e.reviewed_at, 'voided_at', e.voided_at, 'void_reason', e.void_reason,
    'disbursements', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', x.id, 'amount', round(x.amount, xc.decimal_places)::text, 'currency', x.currency,
        'amount_applied', round(x.amount_applied, d)::text, 'payment_date', x.payment_date,
        'rate', case when r.id is null then null else jsonb_build_object(
                  'base', r.base, 'quote', r.quote, 'rate', trim_scale(r.rate)::text, 'effective_date', r.effective_date) end,
        'method_name', m.name, 'reference', x.reference, 'has_receipt', x.receipt_path is not null,
        'status', x.status, 'voided_at', x.voided_at, 'void_reason', x.void_reason
      ) order by x.payment_date, x.created_at), '[]'::jsonb)
      from public.expense_disbursements x
      join public.currencies xc on xc.code = x.currency
      left join public.payment_methods m on m.id = x.method_id
      left join public.exchange_rates r on r.id = x.exchange_rate_id
      where x.expense_id = e.id),
    'can', jsonb_build_object(
      'edit', e.status <> 'void' and private.has_permission(e.business_id, 'expenses.write'),
      'confirm', e.status = 'pending_review' and private.has_permission(e.business_id, 'expenses.write'),
      'disburse', e.status = 'active' and e.amount > v_paid and private.has_permission(e.business_id, 'expenses.disburse'),
      'void', e.status <> 'void' and v_paid = 0 and private.has_permission(e.business_id, 'expenses.void'),
      'void_disbursement', private.has_permission(e.business_id, 'expenses.void')));
end $$;

-- ───────────────────────── núcleo de los reportes

-- Una fila por hecho económico, con su importe original y su conversión. Todas las cifras de los reportes salen de
-- aquí, así que una tarjeta y su detalle siempre suman lo mismo (X16). Cada kind es una base distinta y nunca se
-- suman entre sí (FINANCIAL_RULES §5):
--   service  factura por fin del período de servicio (el de cada línea; sin período, su emisión, marcada no_period)
--   issue    factura por fecha de emisión
--   cash_in  cobro por fecha de pago          cash_out  desembolso por fecha de pago
--   accrued  gasto por fecha del gasto
-- Tasa: la de la fecha del documento (emisión, gasto o pago). Una factura vale lo mismo en servicio y en emisión
-- porque se convierte una vez y luego se reparte entre sus líneas sin perder céntimos (D-055).
create function private.money_ops(p_ids uuid[], p_kinds text[], p_from date, p_to date, p_target text)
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
      and (p_from is null or p.payment_date >= p_from) and (p_to is null or p.payment_date <= p_to)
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

-- Negocios de un reporte: los de la organización con analytics.read, o el elegido. Sin ninguno, 42501.
create function private.report_scope(p jsonb) returns uuid[]
language plpgsql stable security definer set search_path = ''
as $$
declare v_org uuid := private.txt(p, 'organization_id')::uuid; v_bus uuid := private.txt(p, 'business_id')::uuid; v_ids uuid[];
begin
  perform private.require_session();
  v_ids := array(select b.id from public.businesses b
                 where b.organization_id = v_org and b.id in (select private.business_ids('analytics.read'))
                   and (v_bus is null or b.id = v_bus));
  if cardinality(v_ids) = 0 then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'analytics.read';
  end if;
  return v_ids;
end $$;

-- Moneda de un reporte: la pedida (activa) o la de consolidación de la organización.
create function private.report_currency(p jsonb) returns text
language plpgsql stable security definer set search_path = ''
as $$
declare v text := upper(private.txt(p, 'currency'));
begin
  if v is null then
    return (select reporting_currency::text from public.organizations where id = private.txt(p, 'organization_id')::uuid);
  end if;
  if not exists (select 1 from public.currencies where code = v and active) then raise exception 'Esa moneda no está activa'; end if;
  return v;
end $$;

-- ───────────────────────── reporte de monedas

-- Consolidación en una moneda: por base y moneda original, operaciones sin tasa (X14), tasas usadas con su
-- antigüedad (A10) y diferencias de cambio realizadas del período.
create function public.get_fx_report(p jsonb) returns jsonb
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
    where a.business_id = any (v_ids) and a.status = 'active' and p2.status = 'confirmed'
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

-- Qué cambiaría en los reportes al registrar o corregir una tasa. Se enseña antes de guardar: las operaciones y las
-- tasas guardadas en cobros y pagos no cambian, pero la conversión de los reportes sí (D-054).
create function public.preview_rate_impact(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_org uuid := private.txt(p, 'organization_id')::uuid;
  v_over uuid := private.txt(p, 'overrides_id')::uuid;
  v_base text := upper(private.txt(p, 'base')); v_quote text := upper(private.txt(p, 'quote'));
  v_date date := private.date_input(p, 'effective_date', 'La fecha efectiva');
  v_cur text; v_ids uuid[]; v_changes int; v_gains int;
begin
  perform private.require_session();
  if v_org is null or v_org not in (select private.org_ids_with('fx.override')) then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'fx.override';
  end if;
  v_ids := array(select b.id from public.businesses b
                 where b.organization_id = v_org and b.id in (select private.business_ids('fx.override')));
  select reporting_currency::text into v_cur from public.organizations where id = v_org;
  select (count(*) filter (where o.converted is not null))::int, (count(*) filter (where o.converted is null))::int
  into v_changes, v_gains
  from private.money_ops(v_ids, array['issue', 'cash_in', 'accrued', 'cash_out'], null, null, v_cur) o
  where o.currency <> v_cur
    and case when v_over is not null then v_over = any (o.rate_ids)
             else v_cur in (v_base, v_quote) and o.currency in (v_base, v_quote)
                  and o.fx_date >= v_date and (o.rate_date is null or o.rate_date <= v_date) end;
  return jsonb_build_object('currency', v_cur, 'changes', v_changes, 'gains', v_gains);
end $$;

-- ───────────────────────── permisos de ejecución

revoke execute on function
  private.usable_rates(uuid), private.rate_step(uuid, text, text, date), private.rate_on(uuid, text, text, date),
  private.explicit_rate(uuid, uuid, jsonb, text, text, date, text), private.rate_options(uuid),
  private.money_ops(uuid[], text[], date, date, text), private.report_scope(jsonb), private.report_currency(jsonb),
  public.get_fx_report(jsonb), public.preview_rate_impact(jsonb)
from public, anon, authenticated;

grant execute on function public.get_fx_report(jsonb), public.preview_rate_impact(jsonb) to authenticated;
