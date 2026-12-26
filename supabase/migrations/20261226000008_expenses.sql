-- Sistema Financiero 2027 · Fase 5 · Gastos
-- Gastos (devengado por expense_date), desembolsos (caja por payment_date), proveedores, categorías
-- y recurrencias que solo generan gastos «por revisar» (nunca desembolsos).
-- Un desembolso va en la moneda de su gasto (D-030). Nada se borra: se anula con motivo (D-011).

-- ───────────────────────── tablas

create table public.expense_categories (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id     uuid not null,
  name            text not null check (length(btrim(name)) between 1 and 80),
  cost_type       text not null default 'general' check (cost_type in ('direct', 'general')),
  system_key      text check (system_key in ('payment_fees')),  -- categoría que usa el sistema (D-031)
  active          boolean not null default true,
  sort_order      int not null default 0,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, system_key),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict
);
create unique index expense_categories_name_unique on public.expense_categories (business_id, lower(btrim(name)));

create table public.vendors (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id     uuid not null,
  name            text not null check (length(btrim(name)) between 1 and 160),
  tax_id          text check (length(tax_id) <= 40),
  email           text check (length(email) <= 200),
  phone           text check (length(phone) <= 40),
  notes           text check (length(notes) <= 2000),
  active          boolean not null default true,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (business_id, id),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict
);
create unique index vendors_name_unique on public.vendors (business_id, lower(btrim(name)));

create table public.recurring_expenses (
  id                uuid primary key default gen_random_uuid(),
  organization_id   uuid not null,
  business_id       uuid not null,
  vendor_id         uuid,
  category_id       uuid not null,
  cost_type         text not null check (cost_type in ('direct', 'general')),
  client_id         uuid,
  description       text not null check (length(btrim(description)) between 1 and 200),
  amount            numeric(18,4) not null check (amount > 0),
  currency          char(3) not null references public.currencies(code),
  frequency         text not null check (frequency in ('weekly', 'monthly', 'quarterly', 'yearly')),
  next_run_date     date not null,
  end_date          date,
  status            text not null default 'active' check (status in ('active', 'paused')),
  last_generated_id uuid,
  notes             text check (length(notes) <= 2000),
  created_by        uuid references auth.users(id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (business_id, id),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict,
  foreign key (business_id, vendor_id) references public.vendors (business_id, id) on delete restrict,
  foreign key (business_id, category_id) references public.expense_categories (business_id, id) on delete restrict,
  foreign key (organization_id, client_id) references public.clients (organization_id, id) on delete restrict
);

create table public.expenses (
  id                 uuid primary key default gen_random_uuid(),
  organization_id    uuid not null,
  business_id        uuid not null,
  vendor_id          uuid,
  category_id        uuid not null,
  cost_type          text not null check (cost_type in ('direct', 'general')),  -- se copia de la categoría
  client_id          uuid,                                                       -- gasto directo de un cliente
  description        text not null check (length(btrim(description)) between 1 and 200),
  amount             numeric(18,4) not null check (amount > 0),
  currency           char(3) not null references public.currencies(code),
  expense_date       date not null,
  due_date           date,
  status             text not null default 'active' check (status in ('pending_review', 'active', 'void')),
  receipt_path       text check (length(receipt_path) <= 300),
  recurrence_id      uuid,
  related_payment_id uuid,  -- comisión de un cobro (D-031)
  notes              text check (length(notes) <= 2000),
  idempotency_key    uuid,
  reviewed_at        timestamptz,
  reviewed_by        uuid references auth.users(id) on delete set null,
  voided_at          timestamptz,
  voided_by          uuid references auth.users(id) on delete set null,
  void_reason        text,
  created_by         uuid references auth.users(id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (business_id, id),
  unique (business_id, idempotency_key),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict,
  foreign key (business_id, vendor_id) references public.vendors (business_id, id) on delete restrict,
  foreign key (business_id, category_id) references public.expense_categories (business_id, id) on delete restrict,
  foreign key (organization_id, client_id) references public.clients (organization_id, id) on delete restrict,
  foreign key (business_id, recurrence_id) references public.recurring_expenses (business_id, id) on delete restrict,
  foreign key (business_id, related_payment_id) references public.payments (business_id, id) on delete restrict,
  check (due_date is null or due_date >= expense_date),
  check (status <> 'void' or (void_reason is not null and voided_at is not null))
);
create index expenses_list on public.expenses (business_id, expense_date desc);
create index expenses_payment on public.expenses (related_payment_id) where related_payment_id is not null;
-- Una recurrencia genera como máximo un gasto por fecha, aunque dos personas pulsen «Generar» a la vez.
create unique index expenses_recurrence_date on public.expenses (recurrence_id, expense_date) where recurrence_id is not null;

alter table public.recurring_expenses
  add foreign key (business_id, last_generated_id) references public.expenses (business_id, id) on delete restrict;

create table public.expense_disbursements (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id     uuid not null,
  expense_id      uuid not null,
  amount          numeric(18,4) not null check (amount > 0),
  currency        char(3) not null references public.currencies(code),
  payment_date    date not null,
  method_id       uuid,
  reference       text check (length(reference) <= 120),
  receipt_path    text check (length(receipt_path) <= 300),
  status          text not null default 'confirmed' check (status in ('confirmed', 'void')),
  idempotency_key uuid,
  voided_at       timestamptz,
  voided_by       uuid references auth.users(id) on delete set null,
  void_reason     text,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  unique (business_id, idempotency_key),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict,
  foreign key (business_id, expense_id) references public.expenses (business_id, id) on delete restrict,
  foreign key (business_id, method_id) references public.payment_methods (business_id, id) on delete restrict,
  check (status <> 'void' or (void_reason is not null and voided_at is not null))
);
create index expense_disbursements_expense on public.expense_disbursements (expense_id);
create index expense_disbursements_list on public.expense_disbursements (business_id, payment_date desc);

-- ───────────────────────── protecciones

create function private.expense_disbursed(p_expense uuid) returns numeric
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(amount), 0)::numeric(18,4)
  from public.expense_disbursements where expense_id = p_expense and status = 'confirmed'
$$;

-- Un gasto no se borra. Anulado no cambia. Con desembolsos: no baja de lo pagado ni cambia de moneda.
create function private.guard_expense() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_paid numeric;
begin
  if tg_op = 'DELETE' then raise exception 'Un gasto no se elimina: se anula'; end if;
  if old.status = 'void' then raise exception 'Un gasto anulado no se modifica'; end if;
  if new.status = 'pending_review' and old.status <> 'pending_review' then
    raise exception 'Un gasto confirmado no vuelve a estar por revisar';
  end if;
  v_paid := private.expense_disbursed(old.id);
  if new.status = 'void' and v_paid > 0 then
    raise exception 'Este gasto tiene desembolsos: anúlalos antes de anular el gasto';
  end if;
  if v_paid > 0 and new.currency <> old.currency then
    raise exception 'Este gasto tiene desembolsos: no se puede cambiar su moneda';
  end if;
  if new.amount < v_paid then
    raise exception 'El importe no puede ser menor que lo ya pagado (%)', round(v_paid, 2);
  end if;
  if new.business_id <> old.business_id or new.organization_id <> old.organization_id then
    raise exception 'Un gasto no cambia de negocio';
  end if;
  return new;
end $$;
create trigger guard before update or delete on public.expenses
  for each row execute function private.guard_expense();

create function private.guard_disbursement() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then raise exception 'Un desembolso no se elimina: se anula'; end if;
  if old.status = 'confirmed' and new.status = 'void'
     and (to_jsonb(new) - array['status', 'voided_at', 'voided_by', 'void_reason'])
       = (to_jsonb(old) - array['status', 'voided_at', 'voided_by', 'void_reason']) then
    return new;
  end if;
  raise exception 'Un desembolso registrado no se modifica: se anula';
end $$;
create trigger guard before update or delete on public.expense_disbursements
  for each row execute function private.guard_disbursement();

-- Segunda defensa (X13): lo desembolsado nunca supera el gasto, y va en su moneda.
create function private.check_disbursement() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare e public.expenses;
begin
  select * into e from public.expenses where id = new.expense_id;
  if tg_op = 'INSERT' then
    if e.status <> 'active' then raise exception 'Solo se paga un gasto confirmado'; end if;
    if new.currency <> e.currency then raise exception 'El desembolso va en la moneda del gasto (%)', e.currency; end if;
  end if;
  if private.expense_disbursed(e.id) > e.amount then
    raise exception 'Lo desembolsado supera el importe del gasto';
  end if;
  return null;
end $$;
create constraint trigger check_totals after insert or update on public.expense_disbursements
  deferrable initially deferred for each row execute function private.check_disbursement();

-- Un cliente con gastos en un negocio no se puede desvincular de él.
create function private.guard_business_client_expenses() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.expenses where business_id = old.business_id and client_id = old.client_id)
     or exists (select 1 from public.payments where business_id = old.business_id and client_id = old.client_id) then
    raise exception 'Este cliente tiene cobros o gastos en ese negocio: no se puede quitar de él';
  end if;
  return old;
end $$;
create trigger guard_expenses before delete on public.business_clients
  for each row execute function private.guard_business_client_expenses();

-- ───────────────────────── mantenimiento y auditoría

create trigger touch before update on public.expense_categories for each row execute function private.touch_updated_at();
create trigger touch before update on public.vendors            for each row execute function private.touch_updated_at();
create trigger touch before update on public.recurring_expenses for each row execute function private.touch_updated_at();
create trigger touch before update on public.expenses           for each row execute function private.touch_updated_at();

create trigger audit after insert or update or delete on public.expense_categories    for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.vendors               for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.recurring_expenses    for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.expenses              for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.expense_disbursements for each row execute function private.audit_row();

-- Categorías de partida (se renombran, se reclasifican o se desactivan en Ajustes del negocio).
-- Directo = costo de producir el trabajo de un cliente (entra en el margen bruto, FINANCIAL_RULES §6).
create function private.seed_expense_categories(p_business uuid) returns void
language sql security definer set search_path = ''
as $$
  insert into public.expense_categories (organization_id, business_id, name, cost_type, system_key, sort_order)
  select b.organization_id, b.id, c.name, c.cost_type, c.system_key, c.ord
  from public.businesses b
  cross join (values
    ('Colaboradores y freelancers', 'direct', null, 1),
    ('Producción', 'direct', null, 2),
    ('Software y suscripciones', 'general', null, 3),
    ('Equipo', 'general', null, 4),
    ('Publicidad y marketing', 'general', null, 5),
    ('Oficina y servicios', 'general', null, 6),
    ('Impuestos y trámites', 'general', null, 7),
    ('Comisiones de cobro', 'general', 'payment_fees', 8),
    ('Otros', 'general', null, 9)
  ) as c(name, cost_type, system_key, ord)
  where b.id = p_business
  on conflict do nothing
$$;

create function private.on_business_created_categories() returns trigger
language plpgsql security definer set search_path = ''
as $$ begin perform private.seed_expense_categories(new.id); return null; end $$;
create trigger seed_expense_categories after insert on public.businesses
  for each row execute function private.on_business_created_categories();

select private.seed_expense_categories(id) from public.businesses;

-- ───────────────────────── acceso

alter table public.expense_categories    enable row level security;
alter table public.vendors               enable row level security;
alter table public.recurring_expenses    enable row level security;
alter table public.expenses              enable row level security;
alter table public.expense_disbursements enable row level security;

create policy read_expense_categories on public.expense_categories for select to authenticated
  using (business_id in (select private.business_ids('business.read')));
create policy read_vendors on public.vendors for select to authenticated
  using (business_id in (select private.business_ids('expenses.read')));
create policy read_recurring_expenses on public.recurring_expenses for select to authenticated
  using (business_id in (select private.business_ids('expenses.read')));
create policy read_expenses on public.expenses for select to authenticated
  using (business_id in (select private.business_ids('expenses.read')));
create policy read_expense_disbursements on public.expense_disbursements for select to authenticated
  using (business_id in (select private.business_ids('expenses.read')));

revoke all on public.expense_categories, public.vendors, public.recurring_expenses, public.expenses,
  public.expense_disbursements from anon, authenticated;
grant select on public.expense_categories, public.vendors, public.recurring_expenses, public.expenses,
  public.expense_disbursements to authenticated;

-- ───────────────────────── ayudantes

-- Estado mostrado de un gasto (FINANCIAL_RULES §3).
create function private.expense_state(e public.expenses, p_paid numeric) returns text
language sql immutable set search_path = ''
as $$
  select case
    when e.status = 'void' then 'void'
    when e.status = 'pending_review' then 'review'
    when p_paid = 0 then 'pending'
    when p_paid < e.amount then 'partial'
    else 'paid' end
$$;

-- Valida los campos de un gasto (nuevo o editado) que vienen en p; deja el resultado en e.
create function private.expense_fields(e public.expenses, p jsonb) returns public.expenses
language plpgsql stable security definer set search_path = ''
as $$
declare v_d int; v_cat public.expense_categories;
begin
  if p ? 'description' then e.description := regexp_replace(private.txt(p, 'description'), '\s+', ' ', 'g'); end if;
  if p ? 'category_id' then e.category_id := private.txt(p, 'category_id')::uuid; end if;
  if p ? 'vendor_id'   then e.vendor_id := private.txt(p, 'vendor_id')::uuid; end if;
  if p ? 'client_id'   then e.client_id := private.txt(p, 'client_id')::uuid; end if;
  if p ? 'currency'    then e.currency := upper(coalesce(private.txt(p, 'currency'), e.currency)); end if;
  if p ? 'notes'       then e.notes := private.txt(p, 'notes'); end if;
  if p ? 'expense_date' then e.expense_date := private.date_input(p, 'expense_date', 'La fecha del gasto'); end if;
  if p ? 'due_date'    then e.due_date := private.date_input(p, 'due_date', 'El vencimiento'); end if;

  if e.description is null then raise exception 'Describe el gasto'; end if;
  if length(e.description) > 200 then raise exception 'La descripción admite hasta 200 caracteres'; end if;
  if length(coalesce(e.notes, '')) > 2000 then raise exception 'Las notas admiten hasta 2000 caracteres'; end if;
  select * into v_cat from public.expense_categories where id = e.category_id and business_id = e.business_id;
  if v_cat.id is null then raise exception 'Elige una categoría de este negocio'; end if;
  -- El tipo de costo se copia de la categoría y puede cambiarse en el gasto.
  if p ? 'cost_type' and private.txt(p, 'cost_type') is not null then e.cost_type := private.txt(p, 'cost_type');
  elsif p ? 'category_id' or e.cost_type is null then e.cost_type := v_cat.cost_type; end if;
  if e.cost_type not in ('direct', 'general') then raise exception 'El tipo de costo no es válido'; end if;
  if e.vendor_id is not null and not exists (select 1 from public.vendors where id = e.vendor_id and business_id = e.business_id) then
    raise exception 'El proveedor no es de este negocio';
  end if;
  if e.client_id is not null and not exists (select 1 from public.business_clients
                                             where business_id = e.business_id and client_id = e.client_id) then
    raise exception 'El cliente no es de este negocio';
  end if;
  select decimal_places into v_d from public.currencies where code = e.currency and active;
  if v_d is null then raise exception 'La moneda no está activa'; end if;
  if p ? 'amount' then e.amount := private.decimal_input(p, 'amount', v_d, 'El importe'); end if;
  if e.amount is null or e.amount <= 0 then raise exception 'El importe tiene que ser mayor que cero'; end if;
  if e.amount <> round(e.amount, v_d) then raise exception 'El importe en % admite hasta % decimales', e.currency, v_d; end if;
  if e.expense_date is null then raise exception 'Indica la fecha del gasto'; end if;
  if e.due_date is not null and e.due_date < e.expense_date then
    raise exception 'El vencimiento no puede ser anterior a la fecha del gasto';
  end if;
  return e;
end $$;

-- Inserta un desembolso de un gasto ya bloqueado (X13).
create function private.add_disbursement(e public.expenses, p jsonb, p_key uuid) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_d int; v_amount numeric; v_date date; v_method uuid; v_id uuid := gen_random_uuid(); v_paid numeric;
begin
  perform private.require_permission(e.business_id, 'expenses.disburse');
  if e.status <> 'active' then
    raise exception '%', case e.status when 'void' then 'Este gasto está anulado'
                                       else 'Confirma el gasto antes de registrar su pago' end;
  end if;
  -- D-030: en el MVP un desembolso va en la moneda del gasto.
  if private.txt(p, 'currency') is not null and upper(private.txt(p, 'currency')) <> e.currency then
    raise exception 'El desembolso va en la moneda del gasto (%). Pagar en otra moneda llega en la Fase 6', e.currency;
  end if;
  select decimal_places into v_d from public.currencies where code = e.currency;
  v_amount := private.decimal_input(p, 'amount', v_d, 'El importe pagado');
  if v_amount is null or v_amount <= 0 then raise exception 'El importe pagado tiene que ser mayor que cero'; end if;
  v_paid := private.expense_disbursed(e.id);
  if v_paid + v_amount > e.amount then
    raise exception 'Solo quedan % % por pagar de este gasto', round(e.amount - v_paid, v_d), e.currency;
  end if;
  v_date := private.date_input(p, 'payment_date', 'La fecha del pago');
  if v_date is null then raise exception 'Indica la fecha del pago'; end if;
  if v_date > private.today(e.organization_id) then raise exception 'La fecha del pago no puede ser futura'; end if;
  v_method := private.txt(p, 'method_id')::uuid;
  if v_method is not null and not exists (select 1 from public.payment_methods where id = v_method and business_id = e.business_id) then
    raise exception 'El método de pago no es de este negocio';
  end if;
  insert into public.expense_disbursements (id, organization_id, business_id, expense_id, amount, currency, payment_date,
                                            method_id, reference, receipt_path, idempotency_key, created_by)
  values (v_id, e.organization_id, e.business_id, e.id, v_amount, e.currency, v_date, v_method,
          left(private.txt(p, 'reference'), 120), private.receipt_path_input(p, e.business_id, 'expenses'), p_key, auth.uid());
  return v_id;
end $$;

-- ───────────────────────── lectura

create function public.get_expense_options(p_business uuid) returns jsonb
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
    'can', jsonb_build_object('write', private.has_permission(b.id, 'expenses.write'),
                              'disburse', private.has_permission(b.id, 'expenses.disburse'),
                              'void', private.has_permission(b.id, 'expenses.void')));
end $$;

-- Lista paginada. Devengado por expense_date (los gastos filtrados) y pagado por payment_date (caja del período):
-- dos cifras distintas que nunca se mezclan (FINANCIAL_RULES §2 y §5).
create function public.list_expenses(p jsonb) returns jsonb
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
    where e.business_id = any (v_ids)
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

create function public.get_expense(p_id uuid) returns jsonb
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
        'id', x.id, 'amount', round(x.amount, d)::text, 'payment_date', x.payment_date,
        'method_name', m.name, 'reference', x.reference, 'has_receipt', x.receipt_path is not null,
        'status', x.status, 'voided_at', x.voided_at, 'void_reason', x.void_reason
      ) order by x.payment_date, x.created_at), '[]'::jsonb)
      from public.expense_disbursements x left join public.payment_methods m on m.id = x.method_id
      where x.expense_id = e.id),
    'can', jsonb_build_object(
      'edit', e.status <> 'void' and private.has_permission(e.business_id, 'expenses.write'),
      'confirm', e.status = 'pending_review' and private.has_permission(e.business_id, 'expenses.write'),
      'disburse', e.status = 'active' and e.amount > v_paid and private.has_permission(e.business_id, 'expenses.disburse'),
      'void', e.status <> 'void' and v_paid = 0 and private.has_permission(e.business_id, 'expenses.void'),
      'void_disbursement', private.has_permission(e.business_id, 'expenses.void')));
end $$;

-- ───────────────────────── escritura (D-021: las que mueven dinero son idempotentes)

-- Crea un gasto confirmado. Si trae «disbursement», registra también su pago en la misma transacción.
-- Con related_payment_id es la comisión de un cobro (D-031): misma moneda y categoría de comisiones por defecto.
create function public.record_expense(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  e      public.expenses;
  b      public.businesses;
  pay    public.payments;
  v_key  uuid := private.txt(p, 'idempotency_key')::uuid;
  v_prev jsonb;
  v_disb uuid;
begin
  perform private.require_session();
  e.business_id := private.txt(p, 'business_id')::uuid;
  perform private.require_permission(e.business_id, 'expenses.write');
  if v_key is null then raise exception 'Recarga el formulario e inténtalo de nuevo'; end if;
  v_prev := private.idem_begin(v_key, 'record_expense', p);
  if v_prev is not null then return v_prev; end if;
  select * into b from public.businesses where id = e.business_id;
  if not b.active then raise exception 'El negocio está inactivo: no se pueden registrar gastos'; end if;

  e.id := gen_random_uuid();
  e.organization_id := b.organization_id;
  e.currency := b.base_currency;
  e.status := 'active';
  e.related_payment_id := private.txt(p, 'related_payment_id')::uuid;
  if e.related_payment_id is not null then
    select * into pay from public.payments where id = e.related_payment_id and business_id = b.id;
    if pay.id is null or pay.status <> 'confirmed' then raise exception 'El cobro de la comisión no es válido'; end if;
    e.currency := pay.currency;
    e.expense_date := pay.payment_date;
    e.category_id := (select id from public.expense_categories where business_id = b.id and system_key = 'payment_fees');
  end if;
  e := private.expense_fields(e, p);
  if e.related_payment_id is not null and e.currency <> pay.currency then
    raise exception 'La comisión va en la moneda del cobro (%)', pay.currency;
  end if;
  e.receipt_path := private.receipt_path_input(p, b.id, 'expenses');

  insert into public.expenses (id, organization_id, business_id, vendor_id, category_id, cost_type, client_id, description,
                               amount, currency, expense_date, due_date, status, receipt_path, related_payment_id, notes,
                               idempotency_key, created_by)
  values (e.id, e.organization_id, e.business_id, e.vendor_id, e.category_id, e.cost_type, e.client_id, e.description,
          e.amount, e.currency, e.expense_date, e.due_date, 'active', e.receipt_path, e.related_payment_id, e.notes,
          v_key, auth.uid());

  if jsonb_typeof(p->'disbursement') = 'object' then
    select * into e from public.expenses where id = e.id for update;
    v_disb := private.add_disbursement(e, p->'disbursement', null);
  end if;
  return private.idem_end(v_key, jsonb_build_object('id', e.id, 'disbursement_id', v_disb));
end $$;

-- Edita un gasto no anulado. Lo que ya se pagó limita el importe y la moneda (guard_expense).
create function public.update_expense(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare e public.expenses;
begin
  perform private.require_session();
  select * into e from public.expenses where id = private.txt(p, 'id')::uuid for update;
  if e.id is null or not private.has_permission(e.business_id, 'expenses.write') then
    raise exception 'Ese gasto no existe o no tienes permiso para editarlo' using errcode = '42501';
  end if;
  if e.status = 'void' then raise exception 'Un gasto anulado no se modifica'; end if;
  if e.related_payment_id is not null and p ? 'currency' and upper(private.txt(p, 'currency')) <> e.currency then
    raise exception 'La comisión va en la moneda del cobro (%)', e.currency;
  end if;
  e := private.expense_fields(e, p);
  if p ? 'receipt_path' then e.receipt_path := private.receipt_path_input(p, e.business_id, 'expenses'); end if;
  update public.expenses set vendor_id = e.vendor_id, category_id = e.category_id, cost_type = e.cost_type,
    client_id = e.client_id, description = e.description, amount = e.amount, currency = e.currency,
    expense_date = e.expense_date, due_date = e.due_date, notes = e.notes, receipt_path = e.receipt_path
  where id = e.id;
  return jsonb_build_object('id', e.id);
end $$;

-- Un gasto generado por una recurrencia pasa de «por revisar» a confirmado (y entra en los totales).
create function public.confirm_expense(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare e public.expenses;
begin
  perform private.require_session();
  select * into e from public.expenses where id = private.txt(p, 'id')::uuid for update;
  if e.id is null or not private.has_permission(e.business_id, 'expenses.write') then
    raise exception 'Ese gasto no existe o no tienes permiso para confirmarlo' using errcode = '42501';
  end if;
  if e.status <> 'pending_review' then raise exception 'Este gasto ya no está por revisar'; end if;
  perform set_config('app.audit_reason', 'Gasto recurrente revisado y confirmado', true);
  update public.expenses set status = 'active', reviewed_at = now(), reviewed_by = auth.uid() where id = e.id;
  perform set_config('app.audit_reason', '', true);
  return jsonb_build_object('id', e.id);
end $$;

create function public.void_expense(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  e        public.expenses;
  v_reason text := private.txt(p, 'reason');
  v_key    uuid := private.txt(p, 'idempotency_key')::uuid;
  v_prev   jsonb;
begin
  perform private.require_session();
  select * into e from public.expenses where id = private.txt(p, 'expense_id')::uuid for update;
  if e.id is null or not private.has_permission(e.business_id, 'expenses.void') then
    raise exception 'Ese gasto no existe o no tienes permiso para anularlo' using errcode = '42501';
  end if;
  v_prev := private.idem_begin(v_key, 'void_expense', p);
  if v_prev is not null then return v_prev; end if;
  if e.status = 'void' then raise exception 'Este gasto ya está anulado'; end if;
  if private.expense_disbursed(e.id) > 0 then
    raise exception 'Este gasto tiene desembolsos: anúlalos antes de anular el gasto';
  end if;
  if v_reason is null or length(v_reason) < 3 then raise exception 'Escribe el motivo de la anulación'; end if;
  if length(v_reason) > 500 then raise exception 'El motivo admite hasta 500 caracteres'; end if;
  perform set_config('app.audit_action', 'void', true);
  perform set_config('app.audit_reason', v_reason, true);
  update public.expenses set status = 'void', voided_at = now(), voided_by = auth.uid(), void_reason = v_reason
  where id = e.id;
  perform set_config('app.audit_action', '', true);
  perform set_config('app.audit_reason', '', true);
  return private.idem_end(v_key, jsonb_build_object('id', e.id));
end $$;

create function public.record_expense_disbursement(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  e      public.expenses;
  v_key  uuid := private.txt(p, 'idempotency_key')::uuid;
  v_prev jsonb;
  v_id   uuid;
begin
  perform private.require_session();
  select * into e from public.expenses where id = private.txt(p, 'expense_id')::uuid for update;
  if e.id is null or not private.has_permission(e.business_id, 'expenses.disburse') then
    raise exception 'Ese gasto no existe o no tienes permiso para pagarlo' using errcode = '42501';
  end if;
  if v_key is null then raise exception 'Recarga el formulario e inténtalo de nuevo'; end if;
  v_prev := private.idem_begin(v_key, 'record_expense_disbursement', p);
  if v_prev is not null then return v_prev; end if;
  v_id := private.add_disbursement(e, p, v_key);
  return private.idem_end(v_key, jsonb_build_object('id', v_id, 'expense_id', e.id));
end $$;

create function public.void_disbursement(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  x        public.expense_disbursements;
  v_reason text := private.txt(p, 'reason');
  v_key    uuid := private.txt(p, 'idempotency_key')::uuid;
  v_prev   jsonb;
begin
  perform private.require_session();
  select * into x from public.expense_disbursements where id = private.txt(p, 'disbursement_id')::uuid;
  if x.id is null or not private.has_permission(x.business_id, 'expenses.void') then
    raise exception 'Ese desembolso no existe o no tienes permiso para anularlo' using errcode = '42501';
  end if;
  -- Mismo orden que el resto: primero el gasto, después el desembolso.
  perform 1 from public.expenses where id = x.expense_id for update;
  select * into x from public.expense_disbursements where id = x.id for update;
  v_prev := private.idem_begin(v_key, 'void_disbursement', p);
  if v_prev is not null then return v_prev; end if;
  if x.status <> 'confirmed' then raise exception 'Este desembolso ya está anulado'; end if;
  if v_reason is null or length(v_reason) < 3 then raise exception 'Escribe el motivo de la anulación'; end if;
  if length(v_reason) > 500 then raise exception 'El motivo admite hasta 500 caracteres'; end if;
  perform set_config('app.audit_action', 'void', true);
  perform set_config('app.audit_reason', v_reason, true);
  update public.expense_disbursements set status = 'void', voided_at = now(), voided_by = auth.uid(), void_reason = v_reason
  where id = x.id;
  perform set_config('app.audit_action', '', true);
  perform set_config('app.audit_reason', '', true);
  return private.idem_end(v_key, jsonb_build_object('id', x.id, 'expense_id', x.expense_id));
end $$;

create function public.save_vendor(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v public.vendors; v_new boolean := private.txt(p, 'id') is null;
begin
  perform private.require_session();
  if v_new then
    v.business_id := private.txt(p, 'business_id')::uuid;
    perform private.require_permission(v.business_id, 'expenses.write');
    select organization_id into v.organization_id from public.businesses where id = v.business_id;
    v.id := gen_random_uuid(); v.active := true;
  else
    select * into v from public.vendors where id = private.txt(p, 'id')::uuid for update;
    if v.id is null then raise exception 'Ese proveedor no existe o no tienes permiso' using errcode = '42501'; end if;
    perform private.require_permission(v.business_id, 'expenses.write');
  end if;
  if p ? 'name'   then v.name := regexp_replace(private.txt(p, 'name'), '\s+', ' ', 'g'); end if;
  if p ? 'tax_id' then v.tax_id := private.txt(p, 'tax_id'); end if;
  if p ? 'email'  then v.email := lower(private.txt(p, 'email')); end if;
  if p ? 'phone'  then v.phone := private.txt(p, 'phone'); end if;
  if p ? 'notes'  then v.notes := private.txt(p, 'notes'); end if;
  if p ? 'active' then v.active := coalesce((p->>'active')::boolean, v.active); end if;
  if v.name is null then raise exception 'Falta el nombre del proveedor'; end if;
  if length(v.name) > 160 then raise exception 'El nombre admite hasta 160 caracteres'; end if;
  if length(coalesce(v.tax_id, '')) > 40 or length(coalesce(v.phone, '')) > 40 then
    raise exception 'El RTN y el teléfono admiten hasta 40 caracteres';
  end if;
  if v.email is not null and (length(v.email) > 200 or v.email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'El correo del proveedor no es válido';
  end if;
  if length(coalesce(v.notes, '')) > 2000 then raise exception 'Las notas admiten hasta 2000 caracteres'; end if;
  if exists (select 1 from public.vendors where business_id = v.business_id
             and lower(btrim(name)) = lower(btrim(v.name)) and id <> v.id) then
    raise exception 'Ya existe un proveedor llamado "%" en este negocio', v.name;
  end if;
  if v_new then
    insert into public.vendors (id, organization_id, business_id, name, tax_id, email, phone, notes, active, created_by)
    values (v.id, v.organization_id, v.business_id, v.name, v.tax_id, v.email, v.phone, v.notes, v.active, auth.uid());
  else
    update public.vendors set name = v.name, tax_id = v.tax_id, email = v.email, phone = v.phone, notes = v.notes,
      active = v.active where id = v.id;
  end if;
  return jsonb_build_object('id', v.id, 'name', v.name);
end $$;

create function public.save_expense_category(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare c public.expense_categories; v_new boolean := private.txt(p, 'id') is null;
begin
  perform private.require_session();
  if v_new then
    c.business_id := private.txt(p, 'business_id')::uuid;
    perform private.require_permission(c.business_id, 'business.settings');
    select organization_id into c.organization_id from public.businesses where id = c.business_id;
    c.id := gen_random_uuid(); c.cost_type := 'general'; c.active := true;
    c.sort_order := coalesce((select max(sort_order) from public.expense_categories where business_id = c.business_id), 0) + 1;
  else
    select * into c from public.expense_categories where id = private.txt(p, 'id')::uuid for update;
    if c.id is null then raise exception 'Esa categoría no existe o no tienes permiso' using errcode = '42501'; end if;
    perform private.require_permission(c.business_id, 'business.settings');
  end if;
  if p ? 'name'      then c.name := regexp_replace(private.txt(p, 'name'), '\s+', ' ', 'g'); end if;
  if p ? 'cost_type' then c.cost_type := coalesce(private.txt(p, 'cost_type'), c.cost_type); end if;
  if p ? 'active'    then c.active := coalesce((p->>'active')::boolean, c.active); end if;
  if c.name is null then raise exception 'Falta el nombre de la categoría'; end if;
  if length(c.name) > 80 then raise exception 'El nombre admite hasta 80 caracteres'; end if;
  if c.cost_type not in ('direct', 'general') then raise exception 'El tipo de costo no es válido'; end if;
  if c.system_key is not null and not c.active then
    raise exception 'Esta categoría la usa el sistema para las comisiones de cobro: no se puede desactivar';
  end if;
  if exists (select 1 from public.expense_categories where business_id = c.business_id
             and lower(btrim(name)) = lower(btrim(c.name)) and id <> c.id) then
    raise exception 'Ya existe una categoría llamada "%" en este negocio', c.name;
  end if;
  if v_new then
    insert into public.expense_categories (id, organization_id, business_id, name, cost_type, active, sort_order, created_by)
    values (c.id, c.organization_id, c.business_id, c.name, c.cost_type, c.active, c.sort_order, auth.uid());
  else
    update public.expense_categories set name = c.name, cost_type = c.cost_type, active = c.active where id = c.id;
  end if;
  return jsonb_build_object('id', c.id);
end $$;

-- ───────────────────────── recurrencias

create function public.save_recurring_expense(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  r     public.recurring_expenses;
  e     public.expenses;
  v_new boolean := private.txt(p, 'id') is null;
begin
  perform private.require_session();
  if v_new then
    r.business_id := private.txt(p, 'business_id')::uuid;
    perform private.require_permission(r.business_id, 'expenses.write');
    select organization_id, base_currency into r.organization_id, r.currency from public.businesses where id = r.business_id;
    r.id := gen_random_uuid(); r.status := 'active'; r.frequency := 'monthly';
  else
    select * into r from public.recurring_expenses where id = private.txt(p, 'id')::uuid for update;
    if r.id is null then raise exception 'Esa recurrencia no existe o no tienes permiso' using errcode = '42501'; end if;
    perform private.require_permission(r.business_id, 'expenses.write');
  end if;
  if p ? 'frequency' then r.frequency := coalesce(private.txt(p, 'frequency'), r.frequency); end if;
  if p ? 'status'    then r.status := coalesce(private.txt(p, 'status'), r.status); end if;
  if p ? 'next_run_date' then r.next_run_date := private.date_input(p, 'next_run_date', 'La próxima fecha'); end if;
  if p ? 'end_date'  then r.end_date := private.date_input(p, 'end_date', 'La fecha final'); end if;
  if r.frequency not in ('weekly', 'monthly', 'quarterly', 'yearly') then raise exception 'La frecuencia no es válida'; end if;
  if r.status not in ('active', 'paused') then raise exception 'El estado no es válido'; end if;
  if r.next_run_date is null then raise exception 'Indica la próxima fecha del gasto'; end if;
  if r.end_date is not null and r.end_date < r.next_run_date then
    raise exception 'La fecha final no puede ser anterior a la próxima fecha';
  end if;

  -- Los campos del gasto se validan con las mismas reglas que un gasto normal.
  e.business_id := r.business_id; e.organization_id := r.organization_id;
  e.vendor_id := r.vendor_id; e.category_id := r.category_id; e.cost_type := r.cost_type; e.client_id := r.client_id;
  e.description := r.description; e.amount := r.amount; e.currency := r.currency; e.notes := r.notes;
  e.expense_date := r.next_run_date;
  e := private.expense_fields(e, p - 'expense_date' - 'due_date');
  r.vendor_id := e.vendor_id; r.category_id := e.category_id; r.cost_type := e.cost_type; r.client_id := e.client_id;
  r.description := e.description; r.amount := e.amount; r.currency := e.currency; r.notes := e.notes;

  if v_new then
    insert into public.recurring_expenses (id, organization_id, business_id, vendor_id, category_id, cost_type, client_id,
      description, amount, currency, frequency, next_run_date, end_date, status, notes, created_by)
    values (r.id, r.organization_id, r.business_id, r.vendor_id, r.category_id, r.cost_type, r.client_id, r.description,
      r.amount, r.currency, r.frequency, r.next_run_date, r.end_date, r.status, r.notes, auth.uid());
  else
    update public.recurring_expenses set vendor_id = r.vendor_id, category_id = r.category_id, cost_type = r.cost_type,
      client_id = r.client_id, description = r.description, amount = r.amount, currency = r.currency,
      frequency = r.frequency, next_run_date = r.next_run_date, end_date = r.end_date, status = r.status, notes = r.notes
    where id = r.id;
  end if;
  return jsonb_build_object('id', r.id);
end $$;

-- Genera los gastos «por revisar» de las recurrencias vencidas (hasta hoy). Nunca crea desembolsos.
-- Bloquea cada recurrencia: dos personas que pulsen a la vez no duplican nada.
create function public.generate_recurring_expenses(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_org   uuid := private.txt(p, 'organization_id')::uuid;
  v_bus   uuid := private.txt(p, 'business_id')::uuid;
  r       public.recurring_expenses;
  v_today date;
  v_id    uuid;
  v_n     int := 0;
  v_guard int;
begin
  perform private.require_session();
  v_today := private.today(v_org);
  for r in
    select * from public.recurring_expenses x
    where x.organization_id = v_org and (v_bus is null or x.business_id = v_bus)
      and x.business_id in (select private.business_ids('expenses.write'))
      and x.status = 'active' and x.next_run_date <= v_today
    order by x.id for update
  loop
    v_guard := 0;
    while r.next_run_date <= v_today and (r.end_date is null or r.next_run_date <= r.end_date) and v_guard < 60 loop
      v_id := gen_random_uuid();
      insert into public.expenses (id, organization_id, business_id, vendor_id, category_id, cost_type, client_id,
        description, amount, currency, expense_date, status, recurrence_id, notes, created_by)
      values (v_id, r.organization_id, r.business_id, r.vendor_id, r.category_id, r.cost_type, r.client_id,
        r.description, r.amount, r.currency, r.next_run_date, 'pending_review', r.id, r.notes, auth.uid())
      on conflict (recurrence_id, expense_date) where recurrence_id is not null do nothing;
      if found then v_n := v_n + 1; r.last_generated_id := v_id; end if;
      r.next_run_date := (r.next_run_date + case r.frequency
        when 'weekly' then interval '7 days' when 'monthly' then interval '1 month'
        when 'quarterly' then interval '3 months' else interval '1 year' end)::date;
      v_guard := v_guard + 1;
    end loop;
    update public.recurring_expenses set next_run_date = r.next_run_date, last_generated_id = r.last_generated_id
    where id = r.id;
  end loop;
  return jsonb_build_object('generated', v_n);
end $$;

create function public.list_recurring_expenses(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_org uuid := private.txt(p, 'organization_id')::uuid; v_bus uuid := private.txt(p, 'business_id')::uuid;
begin
  perform private.require_session();
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', r.id, 'business_id', r.business_id, 'description', r.description, 'category_id', r.category_id,
      'category_name', c.name, 'cost_type', r.cost_type, 'vendor_id', r.vendor_id, 'vendor_name', v.name,
      'client_id', r.client_id, 'amount', round(r.amount, cur.decimal_places)::text, 'currency', r.currency,
      'frequency', r.frequency, 'next_run_date', r.next_run_date, 'end_date', r.end_date, 'status', r.status,
      'notes', r.notes,
      'due', r.status = 'active' and r.next_run_date <= private.today(r.organization_id)
             and (r.end_date is null or r.next_run_date <= r.end_date),
      'finished', r.end_date is not null and r.next_run_date > r.end_date,
      'can_edit', private.has_permission(r.business_id, 'expenses.write')
    ) order by r.status, r.next_run_date, lower(r.description)), '[]'::jsonb)
    from public.recurring_expenses r
    join public.expense_categories c on c.id = r.category_id
    join public.currencies cur on cur.code = r.currency
    left join public.vendors v on v.id = r.vendor_id
    where r.organization_id = v_org and (v_bus is null or r.business_id = v_bus)
      and r.business_id in (select private.business_ids('expenses.read')));
end $$;

-- ───────────────────────── cobros: comisiones vinculadas (D-031)

create or replace function public.get_payment(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare pay public.payments; d int; v_alloc numeric; v_fees boolean;
begin
  perform private.require_session();
  select * into pay from public.payments where id = p_id;
  if pay.id is null or not private.has_permission(pay.business_id, 'payments.read') then
    raise exception 'Ese cobro no existe o no tienes acceso' using errcode = '42501';
  end if;
  select decimal_places into d from public.currencies where code = pay.currency;
  v_alloc := private.payment_allocated(pay.id);
  v_fees := private.has_permission(pay.business_id, 'expenses.read');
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
    'fees', case when v_fees then (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', e.id, 'description', e.description, 'amount', round(e.amount, d)::text, 'status', e.status,
        'state', private.expense_state(e, private.expense_disbursed(e.id))
      ) order by e.created_at), '[]'::jsonb)
      from public.expenses e where e.related_payment_id = pay.id) else '[]'::jsonb end,
    'can', jsonb_build_object(
      'allocate', pay.status = 'confirmed' and pay.amount > v_alloc
                  and private.has_permission(pay.business_id, 'payments.allocate'),
      'reverse', pay.status = 'confirmed' and private.has_permission(pay.business_id, 'payments.reverse_allocation'),
      'void', pay.status = 'confirmed' and private.has_permission(pay.business_id, 'payments.void'),
      'record_fee', pay.status = 'confirmed' and private.has_permission(pay.business_id, 'expenses.write')));
end $$;

-- ───────────────────────── permisos de ejecución

revoke execute on function
  private.expense_disbursed(uuid), private.guard_expense(), private.guard_disbursement(), private.check_disbursement(),
  private.guard_business_client_expenses(), private.seed_expense_categories(uuid), private.on_business_created_categories(),
  private.expense_state(public.expenses, numeric), private.expense_fields(public.expenses, jsonb),
  private.add_disbursement(public.expenses, jsonb, uuid),
  public.get_expense_options(uuid), public.list_expenses(jsonb), public.get_expense(uuid), public.record_expense(jsonb),
  public.update_expense(jsonb), public.confirm_expense(jsonb), public.void_expense(jsonb),
  public.record_expense_disbursement(jsonb), public.void_disbursement(jsonb), public.save_vendor(jsonb),
  public.save_expense_category(jsonb), public.save_recurring_expense(jsonb), public.generate_recurring_expenses(jsonb),
  public.list_recurring_expenses(jsonb), public.get_payment(uuid)
from public, anon, authenticated;

grant execute on function
  public.get_expense_options(uuid), public.list_expenses(jsonb), public.get_expense(uuid), public.record_expense(jsonb),
  public.update_expense(jsonb), public.confirm_expense(jsonb), public.void_expense(jsonb),
  public.record_expense_disbursement(jsonb), public.void_disbursement(jsonb), public.save_vendor(jsonb),
  public.save_expense_category(jsonb), public.save_recurring_expense(jsonb), public.generate_recurring_expenses(jsonb),
  public.list_recurring_expenses(jsonb), public.get_payment(uuid)
to authenticated;
