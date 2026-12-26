-- Sistema Financiero 2027 · Fase 1 · Control de acceso
-- Ayudantes de permisos (SECURITY DEFINER para leer membresías sin recursión de RLS),
-- políticas de solo lectura y permisos mínimos. Las escrituras van por funciones (D-003).

-- ───────────────────────── ayudantes

-- Organizaciones donde el usuario tiene una membresía activa.
create function private.org_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select organization_id from public.memberships
  where user_id = (select auth.uid()) and status = 'active'
$$;

-- Organizaciones donde el usuario es Owner activo.
create function private.owner_org_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select organization_id from public.memberships
  where user_id = (select auth.uid()) and status = 'active' and role_key = 'owner'
$$;

-- ¿Tiene el usuario este permiso en este negocio? Owner: por su rol en toda la organización.
-- Resto: por su rol en el negocio o por un permiso concedido suelto. La membresía debe estar activa.
create function private.has_permission(p_business uuid, p_permission text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.businesses b
    join public.memberships m on m.organization_id = b.organization_id
    where b.id = p_business and m.user_id = (select auth.uid()) and m.status = 'active' and m.role_key = 'owner'
      and exists (select 1 from public.role_permissions rp where rp.role_key = 'owner' and rp.permission_key = p_permission)
  ) or exists (
    select 1
    from public.business_members bm
    join public.memberships m on m.organization_id = bm.organization_id and m.user_id = bm.user_id and m.status = 'active'
    where bm.business_id = p_business and bm.user_id = (select auth.uid()) and bm.status = 'active'
      and (exists (select 1 from public.role_permissions rp where rp.role_key = bm.role_key and rp.permission_key = p_permission)
           or p_permission = any (bm.extra_permissions))
  )
$$;

-- Negocios donde el usuario tiene este permiso.
create function private.business_ids(p_permission text) returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select b.id
  from public.businesses b
  join public.memberships m on m.organization_id = b.organization_id
  where m.user_id = (select auth.uid()) and m.status = 'active' and m.role_key = 'owner'
    and exists (select 1 from public.role_permissions rp where rp.role_key = 'owner' and rp.permission_key = p_permission)
  union
  select bm.business_id
  from public.business_members bm
  join public.memberships m on m.organization_id = bm.organization_id and m.user_id = bm.user_id and m.status = 'active'
  where bm.user_id = (select auth.uid()) and bm.status = 'active'
    and (exists (select 1 from public.role_permissions rp where rp.role_key = bm.role_key and rp.permission_key = p_permission)
         or p_permission = any (bm.extra_permissions))
$$;

-- Permiso de alcance de organización (solo lo tiene el rol Owner).
create function private.has_org_permission(p_org uuid, p_permission text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.organization_id = p_org and m.user_id = (select auth.uid()) and m.status = 'active' and m.role_key = 'owner'
      and exists (select 1 from public.role_permissions rp where rp.role_key = 'owner' and rp.permission_key = p_permission)
  )
$$;

-- Organizaciones donde el usuario tiene este permiso en la organización o en alguno de sus negocios.
create function private.org_ids_with(p_permission text) returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select m.organization_id from public.memberships m
  where m.user_id = (select auth.uid()) and m.status = 'active' and m.role_key = 'owner'
    and exists (select 1 from public.role_permissions rp where rp.role_key = 'owner' and rp.permission_key = p_permission)
  union
  select b.organization_id from public.businesses b where b.id in (select private.business_ids(p_permission))
$$;

create function private.require_session() returns uuid
language plpgsql stable set search_path = ''
as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'Inicia sesión para continuar' using errcode = '42501'; end if;
  return v;
end $$;

create function private.require_permission(p_business uuid, p_permission text) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_session();
  if p_business is null or not private.has_permission(p_business, p_permission) then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = p_permission;
  end if;
end $$;

create function private.require_org_permission(p_org uuid, p_permission text) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_session();
  if p_org is null or not private.has_org_permission(p_org, p_permission) then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = p_permission;
  end if;
end $$;

-- "Hoy" en la zona de la organización, nunca en la del servidor (D-008).
create function private.today(p_org uuid) returns date
language sql stable security definer set search_path = ''
as $$
  select (now() at time zone coalesce((select timezone from public.organizations where id = p_org), 'America/Tegucigalpa'))::date
$$;

create function private.txt(p jsonb, k text) returns text
language sql immutable set search_path = ''
as $$ select nullif(trim(p->>k), '') $$;

-- ───────────────────────── RLS: lectura

alter table public.currencies       enable row level security;
alter table public.organizations    enable row level security;
alter table public.profiles         enable row level security;
alter table public.roles            enable row level security;
alter table public.permissions      enable row level security;
alter table public.role_permissions enable row level security;
alter table public.memberships      enable row level security;
alter table public.businesses       enable row level security;
alter table public.business_members enable row level security;
alter table public.invitations      enable row level security;
alter table public.exchange_rates   enable row level security;
alter table public.audit_logs       enable row level security;

create policy read_catalog on public.currencies       for select to authenticated using (true);
create policy read_catalog on public.roles            for select to authenticated using (true);
create policy read_catalog on public.permissions      for select to authenticated using (true);
create policy read_catalog on public.role_permissions for select to authenticated using (true);

create policy read_own_orgs on public.organizations for select to authenticated
  using (id in (select private.org_ids()));

create policy read_own_profile on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy read_memberships on public.memberships for select to authenticated
  using (user_id = (select auth.uid()) or organization_id in (select private.owner_org_ids()));

create policy read_businesses on public.businesses for select to authenticated
  using (id in (select private.business_ids('business.read')));

create policy read_business_members on public.business_members for select to authenticated
  using (user_id = (select auth.uid()) or organization_id in (select private.owner_org_ids()));

-- invitations: sin política ni permiso de lectura; se listan por list_members() sin token_hash.

create policy read_rates on public.exchange_rates for select to authenticated
  using (organization_id in (select private.org_ids_with('fx.read')));

create policy read_audit on public.audit_logs for select to authenticated
  using (organization_id in (select private.owner_org_ids())
         or business_id in (select private.business_ids('audit.read')));

-- ───────────────────────── permisos mínimos

revoke all on all tables in schema public from public, anon, authenticated;
grant select on all tables in schema public to authenticated;  -- RLS filtra cada fila
revoke select on public.invitations from authenticated;

revoke all on all tables in schema private from public, anon, authenticated;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

-- Solo los ayudantes que usan las políticas RLS (los evalúa el rol que consulta).
grant execute on function
  private.org_ids(), private.owner_org_ids(), private.has_permission(uuid, text),
  private.business_ids(text), private.has_org_permission(uuid, text), private.org_ids_with(text)
to authenticated;

-- Objetos futuros creados por el rol de migraciones: sin permisos por defecto.
alter default privileges in schema public revoke all on tables from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema private revoke execute on functions from public, anon, authenticated;
