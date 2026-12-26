-- Sistema Financiero 2027 · Fase 2 · Clientes y servicios
-- Clientes a nivel de organización compartidos entre negocios (D-005), agencias con sus clientes
-- finales sin perfiles duplicados y catálogo de servicios por negocio con precio sugerido opcional.
-- Lectura directa (RLS) solo de columnas básicas; la ficha completa y los precios salen por funciones
-- que comprueban clients.read y services.read (el Team Member solo tiene los permisos *_basic).

-- ───────────────────────── tablas

create table public.clients (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete restrict,
  name            text not null check (length(btrim(name)) between 1 and 200),
  client_type     text not null default 'company' check (client_type in ('person', 'company', 'agency')),
  email           text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone           text check (phone is null or length(phone) <= 40),
  country         char(2) check (country is null or country ~ '^[A-Z]{2}$'),
  address         text check (address is null or length(address) <= 500),
  tax_id          text check (tax_id is null or length(tax_id) <= 40),
  notes           text check (notes is null or length(notes) <= 4000),
  status          text not null default 'active' check (status in ('active', 'archived')),
  legacy_ref      text,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (organization_id, id)
);
-- Un nombre por organización, sin distinguir mayúsculas ni espacios de los extremos.
create unique index clients_name_unique on public.clients (organization_id, lower(btrim(name)));

create table public.business_clients (
  organization_id uuid not null,
  business_id     uuid not null,
  client_id       uuid not null,
  created_at      timestamptz not null default now(),
  primary key (business_id, client_id),
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict,
  foreign key (organization_id, client_id) references public.clients (organization_id, id) on delete restrict
);
create index business_clients_client on public.business_clients (client_id);

create table public.agency_clients (
  organization_id uuid not null,
  agency_id       uuid not null,
  end_client_id   uuid not null,
  status          text not null default 'active' check (status in ('active', 'inactive')),
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  primary key (agency_id, end_client_id),
  check (agency_id <> end_client_id),
  foreign key (organization_id, agency_id) references public.clients (organization_id, id) on delete restrict,
  foreign key (organization_id, end_client_id) references public.clients (organization_id, id) on delete restrict
);
create index agency_clients_end on public.agency_clients (end_client_id);

create table public.services (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id     uuid not null,
  name            text not null check (length(btrim(name)) between 1 and 120),
  category        text not null default 'other' check (category in (
                    'short_video', 'long_video', 'podcast', 'ad', 'audit', 'strategy', 'planning', 'consulting', 'other')),
  unit            text not null default 'unit' check (unit in (
                    'video', 'episode', 'piece', 'month', 'hour', 'session', 'project', 'unit')),
  default_price   numeric(18,4) check (default_price is null or default_price >= 0),  -- sugerido, no obliga
  currency        char(3) not null references public.currencies(code),
  description     text check (description is null or length(description) <= 2000),
  active          boolean not null default true,
  sort_order      int not null default 0,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (business_id, id),  -- destino de la FK compuesta de invoice_items (Fase 3)
  foreign key (organization_id, business_id) references public.businesses (organization_id, id) on delete restrict
);
create unique index services_name_unique on public.services (business_id, lower(btrim(name)));

-- ───────────────────────── reglas de agencia

-- La agencia debe ser de tipo agencia y el cliente final no.
create function private.check_agency_link() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select client_type from public.clients where id = new.agency_id) <> 'agency' then
    raise exception 'Solo un cliente de tipo agencia puede tener clientes finales';
  end if;
  if (select client_type from public.clients where id = new.end_client_id) = 'agency' then
    raise exception 'Un cliente final no puede ser de tipo agencia';
  end if;
  return new;
end $$;
create trigger check_link before insert or update on public.agency_clients
  for each row execute function private.check_agency_link();

-- El tipo no puede cambiar si rompe vínculos existentes (activos o no: siguen en el historial).
create function private.check_client_type() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.client_type = 'agency' and new.client_type <> 'agency'
     and exists (select 1 from public.agency_clients where agency_id = new.id) then
    raise exception 'Esta agencia tiene clientes finales vinculados: no puede dejar de ser agencia';
  end if;
  if new.client_type = 'agency' and old.client_type <> 'agency'
     and exists (select 1 from public.agency_clients where end_client_id = new.id) then
    raise exception 'Este cliente es cliente final de una agencia: no puede ser agencia';
  end if;
  return new;
end $$;
create trigger check_type before update of client_type on public.clients
  for each row execute function private.check_client_type();

-- ───────────────────────── catálogo inicial de servicios (§4.2)

-- Sin precios: el precio sugerido lo fija cada negocio (nunca se inventa). Moneda base del negocio.
create function private.seed_services(p_business uuid) returns void
language sql security definer set search_path = ''
as $$
  insert into public.services (organization_id, business_id, name, category, unit, currency, sort_order)
  select b.organization_id, b.id, s.name, s.category, s.unit, b.base_currency, s.ord
  from public.businesses b
  cross join (values
    ('Reel', 'short_video', 'video', 1),
    ('TikTok', 'short_video', 'video', 2),
    ('Short', 'short_video', 'video', 3),
    ('Podcast', 'podcast', 'episode', 4),
    ('Video largo', 'long_video', 'video', 5),
    ('Anuncio', 'ad', 'piece', 6),
    ('Auditoría', 'audit', 'project', 7),
    ('Estrategia mensual', 'strategy', 'month', 8),
    ('Consultoría', 'consulting', 'hour', 9),
    ('Planificación', 'planning', 'project', 10),
    ('Asesoría', 'consulting', 'session', 11)
  ) as s(name, category, unit, ord)
  where b.id = p_business
  on conflict do nothing
$$;

create function private.on_business_created() returns trigger
language plpgsql security definer set search_path = ''
as $$ begin perform private.seed_services(new.id); return null; end $$;
create trigger seed_services after insert on public.businesses
  for each row execute function private.on_business_created();

-- Negocios que ya existían antes de esta migración.
select private.seed_services(id) from public.businesses;

-- ───────────────────────── mantenimiento y auditoría

create trigger touch before update on public.clients        for each row execute function private.touch_updated_at();
create trigger touch before update on public.agency_clients for each row execute function private.touch_updated_at();
create trigger touch before update on public.services       for each row execute function private.touch_updated_at();

create trigger audit after insert or update or delete on public.clients          for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.business_clients for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.agency_clients   for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.services         for each row execute function private.audit_row();

-- ───────────────────────── acceso

-- Clientes vinculados a algún negocio donde el usuario tiene este permiso.
create function private.client_ids(p_permission text) returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select distinct bc.client_id from public.business_clients bc
  where bc.business_id in (select private.business_ids(p_permission))
$$;

alter table public.clients          enable row level security;
alter table public.business_clients enable row level security;
alter table public.agency_clients   enable row level security;
alter table public.services         enable row level security;

create policy read_clients on public.clients for select to authenticated
  using (id in (select private.client_ids('clients.read_basic')));

create policy read_business_clients on public.business_clients for select to authenticated
  using (business_id in (select private.business_ids('clients.read_basic')));

create policy read_agency_clients on public.agency_clients for select to authenticated
  using (agency_id in (select private.client_ids('clients.read_basic'))
         and end_client_id in (select private.client_ids('clients.read_basic')));

create policy read_services on public.services for select to authenticated
  using (business_id in (select private.business_ids('services.read_basic')));

-- Solo columnas básicas: contacto, notas y precios nunca se leen directamente.
revoke all on public.clients, public.business_clients, public.agency_clients, public.services
  from public, anon, authenticated;
grant select (id, organization_id, name, client_type, status, created_at, updated_at) on public.clients to authenticated;
grant select on public.business_clients, public.agency_clients to authenticated;
grant select (id, organization_id, business_id, name, category, unit, description, active, sort_order, created_at, updated_at)
  on public.services to authenticated;

-- ───────────────────────── vistas en JSON

create function private.client_json(c public.clients, p_full boolean) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id, 'organization_id', c.organization_id, 'name', c.name, 'client_type', c.client_type,
    'status', c.status, 'created_at', c.created_at, 'updated_at', c.updated_at, 'full', p_full,
    'businesses', (
      select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'accent', b.accent) order by b.name), '[]'::jsonb)
      from public.business_clients bc join public.businesses b on b.id = bc.business_id
      where bc.client_id = c.id and b.id in (select private.business_ids('clients.read_basic'))),
    'end_client_count', (
      select count(*) from public.agency_clients ac
      where ac.agency_id = c.id and ac.status = 'active'
        and ac.end_client_id in (select private.client_ids('clients.read_basic'))),
    'agency_count', (
      select count(*) from public.agency_clients ac
      where ac.end_client_id = c.id and ac.status = 'active'
        and ac.agency_id in (select private.client_ids('clients.read_basic')))
  ) || case when p_full then jsonb_build_object(
    'email', c.email, 'phone', c.phone, 'country', c.country, 'address', c.address,
    'tax_id', c.tax_id, 'notes', c.notes) else '{}'::jsonb end
$$;

create function private.service_json(s public.services, p_prices boolean) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', s.id, 'business_id', s.business_id, 'name', s.name, 'category', s.category, 'unit', s.unit,
    'description', s.description, 'active', s.active, 'sort_order', s.sort_order, 'updated_at', s.updated_at
  ) || case when p_prices then jsonb_build_object('default_price', s.default_price, 'currency', s.currency)
            else '{}'::jsonb end
$$;

-- ───────────────────────── clientes

-- Lista paginada en el servidor. Filtros: negocio, texto, tipo, estado y clientes finales de una agencia.
-- El texto busca en el nombre y, solo donde el usuario ve la ficha completa, en el correo y el RTN.
create function public.list_clients(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_org    uuid := private.txt(p, 'organization_id')::uuid;
  v_bus    uuid := private.txt(p, 'business_id')::uuid;
  v_q      text := private.txt(p, 'q');
  v_type   text := private.txt(p, 'client_type');
  v_status text := coalesce(private.txt(p, 'status'), 'active');
  v_agency uuid := private.txt(p, 'agency_id')::uuid;
  v_sort   text := coalesce(private.txt(p, 'sort'), 'name');
  v_size   int  := coalesce(private.txt(p, 'page_size')::int, 25);
  v_page   int  := greatest(coalesce(private.txt(p, 'page')::int, 1), 1);
  v_like   text;
  v_basic  uuid[];
  v_full   uuid[];
  v_total  int;
  v_items  jsonb;
begin
  perform private.require_session();
  if v_size not in (10, 25, 50) then v_size := 25; end if;
  if v_status not in ('active', 'archived', 'all') then raise exception 'El filtro de estado no es válido'; end if;
  if v_type is not null and v_type not in ('person', 'company', 'agency') then raise exception 'El filtro de tipo no es válido'; end if;
  if v_sort not in ('name', 'recent') then v_sort := 'name'; end if;
  if v_q is not null then
    v_like := '%' || replace(replace(replace(left(v_q, 100), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;

  v_basic := array(select id from public.businesses
                   where organization_id = v_org and id in (select private.business_ids('clients.read_basic')));
  if v_bus is not null then
    if not (v_bus = any (v_basic)) then
      raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'clients.read_basic';
    end if;
    v_basic := array[v_bus];
  end if;
  v_full := array(select id from public.businesses
                  where organization_id = v_org and id in (select private.business_ids('clients.read')));

  with visible as (
    select c.id, c.name, c.email, c.tax_id, c.created_at,
           exists (select 1 from public.business_clients bc where bc.client_id = c.id and bc.business_id = any (v_full)) as full_access
    from public.clients c
    where c.organization_id = v_org
      and exists (select 1 from public.business_clients bc where bc.client_id = c.id and bc.business_id = any (v_basic))
      and (v_type is null or c.client_type = v_type)
      and (v_status = 'all' or c.status = v_status)
      and (v_agency is null or exists (
             select 1 from public.agency_clients ac
             where ac.agency_id = v_agency and ac.end_client_id = c.id and ac.status = 'active'))
  ), filtered as (
    select * from visible v
    where v_like is null or v.name ilike v_like
       or (v.full_access and (v.email ilike v_like or v.tax_id ilike v_like))
  ), ordered as (
    select f.id, f.full_access,
           row_number() over (order by case when v_sort = 'name' then lower(f.name) end,
                                       f.created_at desc, f.id) as ord
    from filtered f
  )
  select count(*)::int,
         coalesce(jsonb_agg(private.client_json(c, o.full_access) order by o.ord)
                    filter (where o.ord > (v_page - 1) * v_size and o.ord <= v_page * v_size), '[]'::jsonb)
  into v_total, v_items
  from ordered o join public.clients c on c.id = o.id;

  return jsonb_build_object('items', v_items, 'total', v_total, 'page', v_page, 'page_size', v_size);
end $$;

-- Ficha del cliente: básica o completa según el permiso, con sus agencias o sus clientes finales.
create function public.get_client(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare c public.clients; v_full boolean;
begin
  perform private.require_session();
  select * into c from public.clients where id = p_id and id in (select private.client_ids('clients.read_basic'));
  if c.id is null then
    raise exception 'Ese cliente no existe o no tienes acceso' using errcode = '42501';
  end if;
  v_full := p_id in (select private.client_ids('clients.read'));

  return private.client_json(c, v_full) || jsonb_build_object(
    'can_edit', p_id in (select private.client_ids('clients.write')),
    'agencies', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', a.id, 'name', a.name, 'client_status', a.status, 'link_status', ac.status, 'linked_at', ac.created_at
      ) order by ac.status, lower(a.name)), '[]'::jsonb)
      from public.agency_clients ac join public.clients a on a.id = ac.agency_id
      where ac.end_client_id = c.id and a.id in (select private.client_ids('clients.read_basic'))),
    'end_clients', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', e.id, 'name', e.name, 'client_type', e.client_type, 'client_status', e.status,
        'link_status', ac.status, 'linked_at', ac.created_at
      ) order by ac.status, lower(e.name)), '[]'::jsonb)
      from public.agency_clients ac join public.clients e on e.id = ac.end_client_id
      where ac.agency_id = c.id and e.id in (select private.client_ids('clients.read_basic')))
  );
end $$;

-- Crea (con organization_id y business_ids) o actualiza (con id) solo los campos enviados.
-- Los vínculos con negocios solo cambian en los negocios donde el usuario puede escribir clientes.
create function public.save_client(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  c          public.clients;
  v_new      boolean := private.txt(p, 'id') is null;
  v_key      uuid := private.txt(p, 'idempotency_key')::uuid;
  v_prev     jsonb;
  v_ids      uuid[];
  v_writable uuid[];
  v_b        uuid;
begin
  perform private.require_session();
  if p ? 'business_ids' then
    if jsonb_typeof(p->'business_ids') <> 'array' then raise exception 'Elige al menos un negocio para el cliente'; end if;
    v_ids := array(select distinct x::uuid from jsonb_array_elements_text(p->'business_ids') x);
  end if;

  if v_new then
    c.organization_id := private.txt(p, 'organization_id')::uuid;
    if coalesce(cardinality(v_ids), 0) = 0 then raise exception 'Elige al menos un negocio para el cliente'; end if;
    foreach v_b in array v_ids loop
      if not exists (select 1 from public.businesses where id = v_b and organization_id = c.organization_id) then
        raise exception 'No tienes permiso para esta acción' using errcode = '42501';
      end if;
      perform private.require_permission(v_b, 'clients.write');
    end loop;
    v_prev := private.idem_begin(v_key, 'save_client', p);
    if v_prev is not null then return v_prev; end if;
    c.id := gen_random_uuid(); c.client_type := 'company'; c.status := 'active';
    c.created_by := auth.uid(); c.created_at := now(); c.updated_at := now();
  else
    select * into c from public.clients where id = private.txt(p, 'id')::uuid for update;
    if c.id is null or not (c.id in (select private.client_ids('clients.write'))) then
      raise exception 'Ese cliente no existe o no tienes permiso para editarlo' using errcode = '42501';
    end if;
  end if;

  if p ? 'name'        then c.name := regexp_replace(private.txt(p, 'name'), '\s+', ' ', 'g'); end if;
  if p ? 'client_type' then c.client_type := coalesce(private.txt(p, 'client_type'), c.client_type); end if;
  if p ? 'email'       then c.email := lower(private.txt(p, 'email')); end if;
  if p ? 'phone'       then c.phone := private.txt(p, 'phone'); end if;
  if p ? 'country' then
    if upper(private.txt(p, 'country')) !~ '^[A-Z]{2}$' then raise exception 'El país debe ser un código de dos letras'; end if;
    c.country := upper(private.txt(p, 'country'));
  end if;
  if p ? 'address'     then c.address := private.txt(p, 'address'); end if;
  if p ? 'tax_id'      then c.tax_id := private.txt(p, 'tax_id'); end if;
  if p ? 'notes'       then c.notes := private.txt(p, 'notes'); end if;
  if p ? 'status'      then c.status := coalesce(private.txt(p, 'status'), c.status); end if;

  if c.name is null then raise exception 'Falta el nombre del cliente'; end if;
  if length(c.name) > 200 then raise exception 'El nombre admite hasta 200 caracteres'; end if;
  if c.client_type not in ('person', 'company', 'agency') then raise exception 'El tipo de cliente no es válido'; end if;
  if c.status not in ('active', 'archived') then raise exception 'El estado del cliente no es válido'; end if;
  if c.email is not null and c.email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'El correo no es válido'; end if;
  if length(coalesce(c.phone, '')) > 40 then raise exception 'El teléfono admite hasta 40 caracteres'; end if;
  if length(coalesce(c.tax_id, '')) > 40 then raise exception 'El identificador fiscal admite hasta 40 caracteres'; end if;
  if length(coalesce(c.address, '')) > 500 then raise exception 'La dirección admite hasta 500 caracteres'; end if;
  if length(coalesce(c.notes, '')) > 4000 then raise exception 'Las notas admiten hasta 4000 caracteres'; end if;
  if exists (select 1 from public.clients
             where organization_id = c.organization_id and lower(btrim(name)) = lower(btrim(c.name)) and id <> c.id) then
    raise exception 'Ya existe un cliente llamado "%" en la organización. Búscalo en la lista; si no aparece, pide al Owner que lo vincule a tu negocio', c.name;
  end if;
  if not v_new then
    if c.client_type <> 'agency' and exists (select 1 from public.agency_clients where agency_id = c.id) then
      raise exception 'Esta agencia tiene clientes finales vinculados: no puede dejar de ser agencia';
    end if;
    if c.client_type = 'agency' and exists (select 1 from public.agency_clients where end_client_id = c.id) then
      raise exception 'Este cliente es cliente final de una agencia: no puede ser agencia';
    end if;
  end if;

  if v_new then
    insert into public.clients select c.*;
    insert into public.business_clients (organization_id, business_id, client_id)
    select c.organization_id, x, c.id from unnest(v_ids) x;
  else
    update public.clients set name = c.name, client_type = c.client_type, email = c.email, phone = c.phone,
      country = c.country, address = c.address, tax_id = c.tax_id, notes = c.notes, status = c.status
    where id = c.id;

    if v_ids is not null then
      v_writable := array(select id from public.businesses
                          where organization_id = c.organization_id and id in (select private.business_ids('clients.write')));
      if exists (select 1 from unnest(v_ids) x
                 where not (x = any (v_writable))
                   and not exists (select 1 from public.business_clients where client_id = c.id and business_id = x)) then
        raise exception 'No tienes permiso para esta acción' using errcode = '42501';
      end if;
      insert into public.business_clients (organization_id, business_id, client_id)
      select c.organization_id, x, c.id from unnest(v_ids) x where x = any (v_writable)
      on conflict do nothing;
      delete from public.business_clients
      where client_id = c.id and business_id = any (v_writable) and not (business_id = any (v_ids));
      if not exists (select 1 from public.business_clients where client_id = c.id) then
        raise exception 'El cliente debe quedar vinculado al menos a un negocio';
      end if;
    end if;
  end if;

  return private.idem_end(case when v_new then v_key end,
    case when c.id in (select private.client_ids('clients.read_basic')) then public.get_client(c.id)
         else jsonb_build_object('id', c.id, 'name', c.name) end);
end $$;

-- Vincula un cliente final a una agencia (uno existente o uno nuevo creado aquí) o cambia el estado del vínculo.
-- El cliente final queda en los negocios de la agencia donde el usuario puede escribir clientes.
create function public.set_agency_link(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  a          public.clients;
  e          public.clients;
  v_status   text := coalesce(private.txt(p, 'status'), 'active');
  v_end      uuid := private.txt(p, 'end_client_id')::uuid;
  v_key      uuid := private.txt(p, 'idempotency_key')::uuid;
  v_create   boolean := coalesce(jsonb_typeof(p->'new_client') = 'object', false);
  v_prev     jsonb;
  v_writable uuid[];
begin
  perform private.require_session();
  select * into a from public.clients where id = private.txt(p, 'agency_id')::uuid;
  if a.id is null or not (a.id in (select private.client_ids('clients.write'))) then
    raise exception 'Esa agencia no existe o no tienes permiso para editarla' using errcode = '42501';
  end if;
  if a.client_type <> 'agency' then raise exception 'Solo un cliente de tipo agencia puede tener clientes finales'; end if;
  if v_status not in ('active', 'inactive') then raise exception 'El estado del vínculo no es válido'; end if;

  v_writable := array(select bc.business_id from public.business_clients bc
                      where bc.client_id = a.id and bc.business_id in (select private.business_ids('clients.write')));

  if v_create then
    if v_status <> 'active' then raise exception 'Un cliente final nuevo se vincula activo'; end if;
    if private.txt(p->'new_client', 'client_type') = 'agency' then
      raise exception 'Un cliente final no puede ser de tipo agencia';
    end if;
    v_prev := private.idem_begin(v_key, 'set_agency_link', p);
    if v_prev is not null then return v_prev; end if;
    v_end := (public.save_client(
      ((p->'new_client') - 'id' - 'idempotency_key' - 'organization_id' - 'business_ids' - 'status')
      || jsonb_build_object('organization_id', a.organization_id, 'business_ids', to_jsonb(v_writable))
    )->>'id')::uuid;
  else
    select * into e from public.clients where id = v_end and organization_id = a.organization_id;
    if e.id is null or not (e.id in (select private.client_ids('clients.read_basic'))) then
      raise exception 'Ese cliente no existe o no tienes acceso' using errcode = '42501';
    end if;
    if e.id = a.id then raise exception 'Una agencia no puede ser su propio cliente final'; end if;
    if e.client_type = 'agency' then raise exception 'Un cliente final no puede ser de tipo agencia'; end if;
    if v_status = 'inactive' and not exists (
         select 1 from public.agency_clients where agency_id = a.id and end_client_id = e.id) then
      raise exception 'Ese cliente no está vinculado a la agencia';
    end if;
    if v_status = 'active' then
      insert into public.business_clients (organization_id, business_id, client_id)
      select a.organization_id, x, e.id from unnest(v_writable) x
      on conflict do nothing;
    end if;
  end if;

  insert into public.agency_clients (organization_id, agency_id, end_client_id, status, created_by)
  values (a.organization_id, a.id, v_end, v_status, auth.uid())
  on conflict (agency_id, end_client_id) do update set status = excluded.status;

  return private.idem_end(case when v_create then v_key end, public.get_client(a.id));
end $$;

-- ───────────────────────── servicios

-- Catálogo de un negocio. El precio sugerido y su moneda solo salen con services.read.
create function public.list_services(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_bus    uuid := private.txt(p, 'business_id')::uuid;
  v_q      text := private.txt(p, 'q');
  v_cat    text := private.txt(p, 'category');
  v_status text := coalesce(private.txt(p, 'status'), 'all');
  v_like   text;
  v_prices boolean;
begin
  perform private.require_permission(v_bus, 'services.read_basic');
  if v_status not in ('active', 'inactive', 'all') then raise exception 'El filtro de estado no es válido'; end if;
  if v_q is not null then
    v_like := '%' || replace(replace(replace(left(v_q, 100), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  v_prices := private.has_permission(v_bus, 'services.read');

  return jsonb_build_object(
    'business_id', v_bus,
    'prices', v_prices,
    'can_edit', private.has_permission(v_bus, 'services.write'),
    'items', (
      select coalesce(jsonb_agg(private.service_json(s, v_prices) order by s.active desc, s.sort_order, lower(s.name)), '[]'::jsonb)
      from public.services s
      where s.business_id = v_bus
        and (v_cat is null or s.category = v_cat)
        and (v_status = 'all' or s.active = (v_status = 'active'))
        and (v_like is null or s.name ilike v_like or s.description ilike v_like)));
end $$;

-- Crea (con business_id) o actualiza (con id) solo los campos enviados.
create function public.save_service(p jsonb) returns jsonb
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
    s.id := gen_random_uuid(); s.category := 'other'; s.unit := 'unit'; s.active := true;
    s.sort_order := coalesce((select max(sort_order) from public.services where business_id = s.business_id), 0) + 1;
    s.created_by := auth.uid(); s.created_at := now(); s.updated_at := now();
  else
    select * into s from public.services where id = private.txt(p, 'id')::uuid for update;
    if s.id is null then raise exception 'Ese servicio no existe o no tienes permiso para editarlo' using errcode = '42501'; end if;
    perform private.require_permission(s.business_id, 'services.write');
  end if;

  if p ? 'name'        then s.name := regexp_replace(private.txt(p, 'name'), '\s+', ' ', 'g'); end if;
  if p ? 'category'    then s.category := coalesce(private.txt(p, 'category'), s.category); end if;
  if p ? 'unit'        then s.unit := coalesce(private.txt(p, 'unit'), s.unit); end if;
  if p ? 'currency'    then s.currency := upper(coalesce(private.txt(p, 'currency'), s.currency)); end if;
  if p ? 'description' then s.description := private.txt(p, 'description'); end if;
  if p ? 'active'      then s.active := coalesce((p->>'active')::boolean, s.active); end if;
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

  if v_new then
    insert into public.services select s.*;
  else
    update public.services set name = s.name, category = s.category, unit = s.unit, default_price = s.default_price,
      currency = s.currency, description = s.description, active = s.active
    where id = s.id;
  end if;

  return private.idem_end(case when v_new then v_key end,
    (select private.service_json(x, private.has_permission(x.business_id, 'services.read')) from public.services x where x.id = s.id));
end $$;

-- ───────────────────────── permisos de ejecución

revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

grant execute on function
  private.org_ids(), private.owner_org_ids(), private.has_permission(uuid, text),
  private.business_ids(text), private.has_org_permission(uuid, text), private.org_ids_with(text),
  private.client_ids(text)
to authenticated;

grant execute on function
  public.me(), public.update_profile(jsonb), public.update_organization(uuid, jsonb), public.save_business(jsonb),
  public.list_members(uuid), public.create_invitation(jsonb), public.revoke_invitation(uuid),
  public.accept_invitation(text), public.update_member_access(jsonb), public.set_exchange_rate(jsonb),
  public.list_clients(jsonb), public.get_client(uuid), public.save_client(jsonb), public.set_agency_link(jsonb),
  public.list_services(jsonb), public.save_service(jsonb)
to authenticated;

grant execute on function public.invitation_preview(text) to service_role;
