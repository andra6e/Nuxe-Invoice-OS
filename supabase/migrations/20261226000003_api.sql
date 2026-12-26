-- Sistema Financiero 2027 · Fase 1 · API
-- Auditoría por triggers, idempotencia, perfiles automáticos y funciones RPC de la Fase 1.
-- Toda función expuesta: SECURITY DEFINER, search_path vacío, permiso comprobado al inicio.

-- ───────────────────────── mantenimiento de filas

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end $$;

create trigger touch before update on public.organizations    for each row execute function private.touch_updated_at();
create trigger touch before update on public.profiles         for each row execute function private.touch_updated_at();
create trigger touch before update on public.memberships      for each row execute function private.touch_updated_at();
create trigger touch before update on public.businesses       for each row execute function private.touch_updated_at();
create trigger touch before update on public.business_members for each row execute function private.touch_updated_at();

-- Cada cuenta nueva de Auth tiene su perfil.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();

-- ───────────────────────── auditoría (D-022)

-- La acción y el motivo pueden fijarse con set_config('app.audit_action' | 'app.audit_reason', …, true).
create function private.audit_row() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_old jsonb; v_new jsonb; v_org uuid; v_bus uuid;
  v_action text := coalesce(nullif(current_setting('app.audit_action', true), ''), lower(tg_op));
begin
  if tg_op <> 'INSERT' then v_old := to_jsonb(old) - 'token_hash'; end if;
  if tg_op <> 'DELETE' then v_new := to_jsonb(new) - 'token_hash'; end if;
  if tg_op = 'UPDATE' and (v_old - 'updated_at') = (v_new - 'updated_at') then return null; end if;

  if tg_table_name = 'organizations' then
    v_org := coalesce(v_new->>'id', v_old->>'id')::uuid;
  else
    v_org := coalesce(v_new->>'organization_id', v_old->>'organization_id')::uuid;
  end if;
  if tg_table_name = 'businesses' then
    v_bus := coalesce(v_new->>'id', v_old->>'id')::uuid;
  else
    v_bus := coalesce(v_new->>'business_id', v_old->>'business_id')::uuid;
  end if;

  insert into public.audit_logs (organization_id, business_id, actor_user_id, action, entity_type, entity_id, old_values, new_values, reason)
  values (v_org, v_bus, auth.uid(), v_action, tg_table_name, coalesce(v_new->>'id', v_old->>'id')::uuid,
          v_old, v_new, nullif(current_setting('app.audit_reason', true), ''));
  return null;
end $$;

create trigger audit after insert or update or delete on public.organizations    for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.memberships      for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.businesses       for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.business_members for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.invitations      for each row execute function private.audit_row();
create trigger audit after insert or update or delete on public.exchange_rates   for each row execute function private.audit_row();

-- ───────────────────────── idempotencia (D-021)

-- Devuelve el resultado guardado si la clave ya se usó con la misma petición; null si es nueva.
-- Una petición concurrente con la misma clave espera a la primera (bloqueo de la fila).
create function private.idem_begin(p_key uuid, p_operation text, p_request jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_hash bytea := sha256(convert_to(p_request::text, 'UTF8')); r private.idempotency_keys;
begin
  if p_key is null then return null; end if;
  insert into private.idempotency_keys (user_id, key, operation, request_sha256)
  values (auth.uid(), p_key, p_operation, v_hash) on conflict do nothing;
  select * into r from private.idempotency_keys where user_id = auth.uid() and key = p_key for update;
  if r.operation <> p_operation or r.request_sha256 <> v_hash then
    raise exception 'Esta operación ya se envió con otros datos. Recarga el formulario e inténtalo de nuevo';
  end if;
  return r.result;
end $$;

create function private.idem_end(p_key uuid, p_result jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  if p_key is not null then
    update private.idempotency_keys set result = p_result where user_id = auth.uid() and key = p_key;
  end if;
  return p_result;
end $$;

-- ───────────────────────── límite de frecuencia

create function private.hit_rate_limit(p_bucket text, p_max int, p_window interval) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_start timestamptz := to_timestamp(floor(extract(epoch from now()) / extract(epoch from p_window)) * extract(epoch from p_window));
        v_hits int;
begin
  insert into private.rate_limits (bucket, window_start, hits) values (p_bucket, v_start, 1)
  on conflict (bucket, window_start) do update set hits = private.rate_limits.hits + 1
  returning hits into v_hits;
  if v_hits > p_max then
    raise exception 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo';
  end if;
end $$;

-- ───────────────────────── vistas en JSON

create function private.business_json(b public.businesses) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', b.id, 'organization_id', b.organization_id, 'name', b.name, 'slug', b.slug, 'kind', b.kind,
    'legal_name', b.legal_name, 'tax_id', b.tax_id, 'address', b.address, 'email', b.email, 'phone', b.phone,
    'accent', b.accent, 'base_currency', b.base_currency, 'invoice_prefix', b.invoice_prefix,
    'default_due_days', b.default_due_days, 'default_terms', b.default_terms,
    'payment_instructions', b.payment_instructions, 'active', b.active,
    'permissions', (select coalesce(jsonb_agg(p.key order by p.key), '[]'::jsonb)
                    from public.permissions p where private.has_permission(b.id, p.key)))
$$;

-- ───────────────────────── sesión

-- Todo lo que la interfaz necesita saber del usuario: perfil, organizaciones, negocios y permisos.
create function public.me() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_uid uuid := private.require_session();
begin
  return jsonb_build_object(
    'user_id', v_uid,
    'email', (select email from auth.users where id = v_uid),
    'profile', (select jsonb_build_object('full_name', p.full_name, 'locale', p.locale, 'timezone', p.timezone, 'theme', p.theme)
                from public.profiles p where p.id = v_uid),
    'organizations', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', o.id, 'name', o.name, 'role', m.role_key, 'reporting_currency', o.reporting_currency,
        'timezone', o.timezone, 'revenue_recognition', o.revenue_recognition, 'today', private.today(o.id),
        'permissions', (select coalesce(jsonb_agg(rp.permission_key order by rp.permission_key), '[]'::jsonb)
                        from public.role_permissions rp where m.role_key = 'owner' and rp.role_key = 'owner'
                          and rp.permission_key in ('org.manage', 'members.manage', 'business.create', 'invoice_sequence.manage', 'audit.read', 'import.run'))
      ) order by o.created_at), '[]'::jsonb)
      from public.memberships m join public.organizations o on o.id = m.organization_id
      where m.user_id = v_uid and m.status = 'active'),
    'businesses', (
      select coalesce(jsonb_agg(private.business_json(b) order by b.active desc, b.name), '[]'::jsonb)
      from public.businesses b where b.id in (select private.business_ids('business.read')))
  );
end $$;

create function public.update_profile(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := private.require_session(); v_tz text := private.txt(p, 'timezone');
begin
  if v_tz is not null and not exists (select 1 from pg_catalog.pg_timezone_names where name = v_tz) then
    raise exception 'La zona horaria no es válida';
  end if;
  update public.profiles set
    full_name = case when p ? 'full_name' then private.txt(p, 'full_name') else full_name end,
    locale    = case when p ? 'locale' then coalesce(private.txt(p, 'locale'), locale) else locale end,
    theme     = case when p ? 'theme' then coalesce(private.txt(p, 'theme'), theme) else theme end,
    timezone  = case when p ? 'timezone' then v_tz else timezone end
  where id = v_uid;
  return public.me()->'profile';
end $$;

-- ───────────────────────── organización

create function public.update_organization(p_org uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare o public.organizations;
begin
  perform private.require_org_permission(p_org, 'org.manage');
  select * into o from public.organizations where id = p_org for update;
  if p ? 'name' then o.name := private.txt(p, 'name'); end if;
  if p ? 'reporting_currency' then o.reporting_currency := upper(private.txt(p, 'reporting_currency')); end if;
  if p ? 'timezone' then o.timezone := private.txt(p, 'timezone'); end if;
  if p ? 'revenue_recognition' then o.revenue_recognition := private.txt(p, 'revenue_recognition'); end if;

  if o.name is null then raise exception 'Falta el nombre de la organización'; end if;
  if not exists (select 1 from public.currencies where code = o.reporting_currency and active) then
    raise exception 'La moneda de consolidación no está activa';
  end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = o.timezone) then
    raise exception 'La zona horaria no es válida';
  end if;

  update public.organizations set name = o.name, reporting_currency = o.reporting_currency,
    timezone = o.timezone, revenue_recognition = o.revenue_recognition where id = p_org;
  return (select to_jsonb(x) - 'settings' from public.organizations x where x.id = p_org);
end $$;

-- ───────────────────────── negocios

-- Crea (sin id, con organization_id) o actualiza (con id) solo los campos enviados.
create function public.save_business(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  b public.businesses; v_new boolean := private.txt(p, 'id') is null;
  v_key uuid := private.txt(p, 'idempotency_key')::uuid; v_prev jsonb; v_slug text;
begin
  if v_new then
    b.organization_id := private.txt(p, 'organization_id')::uuid;
    perform private.require_org_permission(b.organization_id, 'business.create');
    v_prev := private.idem_begin(v_key, 'save_business', p);
    if v_prev is not null then return v_prev; end if;
    b.id := gen_random_uuid(); b.kind := 'services'; b.accent := '#2BD2C1'; b.base_currency := 'USD';
    b.default_due_days := 15; b.payment_instructions := '[]'::jsonb; b.settings := '{}'::jsonb; b.active := true;
    b.created_by := auth.uid(); b.created_at := now(); b.updated_at := now();
  else
    select * into b from public.businesses where id = (p->>'id')::uuid for update;
    if b.id is null then raise exception 'Ese negocio ya no existe' using errcode = '42501'; end if;
    perform private.require_permission(b.id, 'business.settings');
  end if;

  if p ? 'name'                 then b.name := private.txt(p, 'name'); end if;
  if p ? 'slug'                 then b.slug := lower(private.txt(p, 'slug')); end if;
  if p ? 'kind'                 then b.kind := coalesce(private.txt(p, 'kind'), b.kind); end if;
  if p ? 'legal_name'           then b.legal_name := private.txt(p, 'legal_name'); end if;
  if p ? 'tax_id'               then b.tax_id := private.txt(p, 'tax_id'); end if;
  if p ? 'address'              then b.address := private.txt(p, 'address'); end if;
  if p ? 'email'                then b.email := lower(private.txt(p, 'email')); end if;
  if p ? 'phone'                then b.phone := private.txt(p, 'phone'); end if;
  if p ? 'accent'               then b.accent := coalesce(private.txt(p, 'accent'), b.accent); end if;
  if p ? 'base_currency'        then b.base_currency := upper(coalesce(private.txt(p, 'base_currency'), b.base_currency)); end if;
  if p ? 'invoice_prefix'       then b.invoice_prefix := upper(private.txt(p, 'invoice_prefix')); end if;
  if p ? 'default_due_days'     then b.default_due_days := coalesce(private.txt(p, 'default_due_days')::smallint, b.default_due_days); end if;
  if p ? 'default_terms'        then b.default_terms := private.txt(p, 'default_terms'); end if;
  if p ? 'payment_instructions' then b.payment_instructions := coalesce(p->'payment_instructions', '[]'::jsonb); end if;
  if p ? 'active'               then b.active := coalesce((p->>'active')::boolean, b.active); end if;

  if b.name is null then raise exception 'Falta el nombre del negocio'; end if;
  if b.invoice_prefix is null then raise exception 'Falta el prefijo de las facturas'; end if;
  if b.invoice_prefix !~ '^[A-Z]{2,6}$' then raise exception 'El prefijo lleva de 2 a 6 letras, sin números ni espacios'; end if;
  if b.slug is null then
    v_slug := lower(regexp_replace(regexp_replace(translate(b.name, 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN'), '[^A-Za-z0-9]+', '-', 'g'), '(^-+|-+$)', '', 'g'));
    b.slug := left(coalesce(nullif(v_slug, ''), 'negocio'), 60);
  end if;
  if b.slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then raise exception 'La dirección corta solo admite minúsculas, números y guiones'; end if;
  if not exists (select 1 from public.currencies where code = b.base_currency and active) then
    raise exception 'La moneda base no está activa';
  end if;
  if b.default_due_days < 0 or b.default_due_days > 365 then raise exception 'El plazo de pago va de 0 a 365 días'; end if;
  if jsonb_typeof(b.payment_instructions) <> 'array' or exists (
       select 1 from jsonb_array_elements(b.payment_instructions) e
       where jsonb_typeof(e) <> 'object' or private.txt(e, 'title') is null
          or jsonb_typeof(coalesce(e->'lines', '[]'::jsonb)) <> 'array') then
    raise exception 'Cada instrucción de pago necesita un título y una lista de líneas';
  end if;
  if exists (select 1 from public.businesses where organization_id = b.organization_id and slug = b.slug and id <> b.id) then
    raise exception 'Ya existe un negocio con la dirección "%"', b.slug;
  end if;
  if exists (select 1 from public.businesses where organization_id = b.organization_id and invoice_prefix = b.invoice_prefix and id <> b.id) then
    raise exception 'El prefijo % ya lo usa otro negocio', b.invoice_prefix;
  end if;

  insert into public.businesses select b.*
  on conflict (id) do update set
    name = excluded.name, slug = excluded.slug, kind = excluded.kind, legal_name = excluded.legal_name,
    tax_id = excluded.tax_id, address = excluded.address, email = excluded.email, phone = excluded.phone,
    accent = excluded.accent, base_currency = excluded.base_currency, invoice_prefix = excluded.invoice_prefix,
    default_due_days = excluded.default_due_days, default_terms = excluded.default_terms,
    payment_instructions = excluded.payment_instructions, active = excluded.active;

  return private.idem_end(case when v_new then v_key end,
    (select private.business_json(x) from public.businesses x where x.id = b.id));
end $$;

-- ───────────────────────── miembros e invitaciones

create function public.list_members(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_org_permission(p_org, 'members.manage');
  return jsonb_build_object(
    'members', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'user_id', m.user_id, 'email', u.email, 'full_name', pr.full_name, 'role', m.role_key, 'status', m.status,
        'since', m.created_at,
        'businesses', (select coalesce(jsonb_agg(jsonb_build_object(
            'business_id', bm.business_id, 'name', b.name, 'role', bm.role_key,
            'extra_permissions', to_jsonb(bm.extra_permissions), 'status', bm.status) order by b.name), '[]'::jsonb)
          from public.business_members bm join public.businesses b on b.id = bm.business_id
          where bm.user_id = m.user_id and bm.organization_id = p_org)
      ) order by (m.role_key = 'owner') desc, u.email), '[]'::jsonb)
      from public.memberships m
      join auth.users u on u.id = m.user_id
      left join public.profiles pr on pr.id = m.user_id
      where m.organization_id = p_org),
    'invitations', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', i.id, 'email', i.email, 'role', i.role_key, 'expires_at', i.expires_at, 'created_at', i.created_at,
        'status', case when i.revoked_at is not null then 'revoked' when i.accepted_at is not null then 'accepted'
                       when i.expires_at < now() then 'expired' else 'pending' end,
        'businesses', (select coalesce(jsonb_agg(b.name order by b.name), '[]'::jsonb) from public.businesses b where b.id = any (i.business_ids))
      ) order by i.created_at desc), '[]'::jsonb)
      from public.invitations i where i.organization_id = p_org and i.created_at > now() - interval '90 days'),
    'grantable_permissions', (select coalesce(jsonb_agg(jsonb_build_object('key', key, 'description', description) order by key), '[]'::jsonb)
                              from public.permissions where grantable)
  );
end $$;

-- Crea una invitación y devuelve el token en claro UNA sola vez. En la base solo queda su SHA-256.
create function public.create_invitation(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_org uuid := private.txt(p, 'organization_id')::uuid;
  v_email text := lower(private.txt(p, 'email'));
  v_role text := private.txt(p, 'role');
  v_hours int := coalesce(private.txt(p, 'expires_in_hours')::int, 72);
  v_businesses uuid[];
  v_token text; v_id uuid;
begin
  perform private.require_org_permission(v_org, 'members.manage');
  perform private.hit_rate_limit('invite:' || v_org::text, 30, interval '1 hour');

  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'El correo no es válido'; end if;
  if v_role is null or v_role not in ('finance_manager', 'team_member') then raise exception 'El rol debe ser Finanzas o Equipo'; end if;
  if v_hours < 1 or v_hours > 336 then raise exception 'La invitación caduca entre 1 hora y 14 días'; end if;
  select array_agg(distinct x::uuid) into v_businesses
  from jsonb_array_elements_text(coalesce(p->'business_ids', '[]'::jsonb)) x;
  if v_businesses is null then raise exception 'Elige al menos un negocio'; end if;
  if exists (select 1 from unnest(v_businesses) x where not exists (
      select 1 from public.businesses b where b.id = x and b.organization_id = v_org)) then
    raise exception 'Uno de los negocios no pertenece a esta organización';
  end if;
  if exists (select 1 from public.memberships m join auth.users u on u.id = m.user_id
             where m.organization_id = v_org and lower(u.email) = v_email) then
    raise exception 'Esa persona ya es miembro. Cambia su acceso desde la lista de miembros';
  end if;

  -- Una invitación pendiente por correo: la anterior queda revocada.
  perform set_config('app.audit_action', 'revoke', true);
  update public.invitations set revoked_at = now(), revoked_by = auth.uid()
  where organization_id = v_org and email = v_email and accepted_at is null and revoked_at is null;
  perform set_config('app.audit_action', '', true);

  v_token := rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=');
  insert into public.invitations (organization_id, email, role_key, business_ids, token_hash, expires_at, invited_by)
  values (v_org, v_email, v_role, v_businesses, sha256(convert_to(v_token, 'UTF8')), now() + make_interval(hours => v_hours), auth.uid())
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'email', v_email, 'role', v_role, 'token', v_token,
    'expires_at', (select expires_at from public.invitations where id = v_id));
end $$;

create function public.revoke_invitation(p_id uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare i public.invitations;
begin
  select * into i from public.invitations where id = p_id for update;
  if i.id is null then raise exception 'Esa invitación ya no existe' using errcode = '42501'; end if;
  perform private.require_org_permission(i.organization_id, 'members.manage');
  if i.accepted_at is not null then raise exception 'La invitación ya fue aceptada'; end if;
  if i.revoked_at is not null then raise exception 'La invitación ya estaba revocada'; end if;
  perform set_config('app.audit_action', 'revoke', true);
  update public.invitations set revoked_at = now(), revoked_by = auth.uid() where id = p_id;
  perform set_config('app.audit_action', '', true);
  return jsonb_build_object('id', p_id, 'status', 'revoked');
end $$;

-- Solo para el servidor (service_role): datos mínimos para la pantalla de aceptación.
create function public.invitation_preview(p_token text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'organization', o.name, 'email', i.email, 'role', r.name, 'expires_at', i.expires_at,
    'user_exists', exists (select 1 from auth.users u where lower(u.email) = i.email),
    'businesses', (select coalesce(jsonb_agg(b.name order by b.name), '[]'::jsonb) from public.businesses b where b.id = any (i.business_ids)),
    'status', case when i.revoked_at is not null then 'revoked' when i.accepted_at is not null then 'accepted'
                   when i.expires_at < now() then 'expired' else 'pending' end)
  from public.invitations i
  join public.organizations o on o.id = i.organization_id
  join public.roles r on r.key = i.role_key
  where p_token is not null and length(p_token) between 40 and 64
    and i.token_hash = sha256(convert_to(p_token, 'UTF8'))
$$;

-- El usuario con sesión acepta su invitación. El correo de la cuenta debe coincidir.
create function public.accept_invitation(p_token text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid := private.require_session(); i public.invitations; v_email text; v_b uuid;
begin
  perform private.hit_rate_limit('accept:' || v_uid::text, 20, interval '1 hour');
  select * into i from public.invitations
  where p_token is not null and token_hash = sha256(convert_to(p_token, 'UTF8')) for update;
  if i.id is null then raise exception 'La invitación no existe o el enlace está incompleto'; end if;
  if i.revoked_at is not null then raise exception 'Esta invitación fue revocada'; end if;
  if i.accepted_at is not null then raise exception 'Esta invitación ya fue aceptada'; end if;
  if i.expires_at < now() then raise exception 'Esta invitación caducó. Pide una nueva'; end if;
  select lower(email) into v_email from auth.users where id = v_uid;
  if v_email is distinct from i.email then raise exception 'Esta invitación es para otro correo'; end if;

  insert into public.memberships (organization_id, user_id, role_key)
  values (i.organization_id, v_uid, i.role_key)
  on conflict (organization_id, user_id) do update
    set status = 'active', role_key = case when public.memberships.role_key = 'owner' then 'owner' else excluded.role_key end;

  foreach v_b in array i.business_ids loop
    insert into public.business_members (organization_id, business_id, user_id, role_key)
    values (i.organization_id, v_b, v_uid, i.role_key)
    on conflict (business_id, user_id) do update set role_key = excluded.role_key, status = 'active';
  end loop;

  perform set_config('app.audit_action', 'accept', true);
  update public.invitations set accepted_at = now(), accepted_by = v_uid where id = i.id;
  perform set_config('app.audit_action', '', true);
  return jsonb_build_object('organization_id', i.organization_id);
end $$;

-- Reemplaza los accesos por negocio de un miembro y su estado. No toca al Owner.
-- p: organization_id, user_id, status?, businesses?: [{business_id, role, extra_permissions[]}]
create function public.update_member_access(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_org uuid := private.txt(p, 'organization_id')::uuid;
  v_user uuid := private.txt(p, 'user_id')::uuid;
  m public.memberships; e jsonb; v_role text; v_extra text[]; v_ids uuid[] := '{}';
begin
  perform private.require_org_permission(v_org, 'members.manage');
  select * into m from public.memberships where organization_id = v_org and user_id = v_user for update;
  if m.id is null then raise exception 'Esa persona no es miembro de la organización'; end if;
  if m.role_key = 'owner' then raise exception 'El acceso del propietario no se cambia desde aquí'; end if;

  if p ? 'status' then
    if private.txt(p, 'status') not in ('active', 'suspended') then raise exception 'Estado no válido'; end if;
    update public.memberships set status = private.txt(p, 'status') where id = m.id;
  end if;

  if p ? 'businesses' then
    if jsonb_typeof(p->'businesses') <> 'array' then raise exception 'La lista de negocios no es válida'; end if;
    for e in select * from jsonb_array_elements(p->'businesses') loop
      v_role := private.txt(e, 'role');
      if v_role not in ('finance_manager', 'team_member') then raise exception 'El rol debe ser Finanzas o Equipo'; end if;
      if not exists (select 1 from public.businesses where id = (e->>'business_id')::uuid and organization_id = v_org) then
        raise exception 'Uno de los negocios no pertenece a esta organización';
      end if;
      select coalesce(array_agg(distinct x order by x), '{}') into v_extra from jsonb_array_elements_text(coalesce(e->'extra_permissions', '[]'::jsonb)) x;
      if exists (select 1 from unnest(v_extra) x where not exists (select 1 from public.permissions where key = x and grantable)) then
        raise exception 'Hay un permiso que no se puede conceder suelto';
      end if;
      insert into public.business_members (organization_id, business_id, user_id, role_key, extra_permissions)
      values (v_org, (e->>'business_id')::uuid, v_user, v_role, v_extra)
      on conflict (business_id, user_id) do update set role_key = excluded.role_key, extra_permissions = excluded.extra_permissions, status = 'active';
      v_ids := v_ids || (e->>'business_id')::uuid;
    end loop;
    delete from public.business_members where organization_id = v_org and user_id = v_user and not (business_id = any (v_ids));
  end if;

  return (select e2 from jsonb_array_elements(public.list_members(v_org)->'members') e2 where e2->>'user_id' = v_user::text);
end $$;

-- ───────────────────────── tasas de cambio

-- Inserta una tasa manual. Nunca modifica una existente: sobrescribir crea otra fila (D-009, §5.2).
create function public.set_exchange_rate(p jsonb) returns jsonb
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

  insert into public.exchange_rates (organization_id, base, quote, rate, effective_date, source, overrides_id, note, created_by)
  values (v_org, v_base, v_quote, round(v_rate, 10), v_date, 'manual', v_over, private.txt(p, 'note'), auth.uid())
  returning id into v_id;
  return (select to_jsonb(r) from public.exchange_rates r where r.id = v_id);
end $$;

-- ───────────────────────── arranque (solo desde el editor SQL de Supabase)

-- Crea la organización y hace Owner a una cuenta ya creada en Authentication > Users.
create function private.bootstrap_owner(p_email text, p_org_name text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid; v_org uuid;
begin
  select id into v_uid from auth.users where lower(email) = lower(trim(p_email));
  if v_uid is null then raise exception 'No existe ninguna cuenta con ese correo. Créala primero en Authentication > Users'; end if;
  if exists (select 1 from public.memberships where user_id = v_uid) then
    raise exception 'Esa cuenta ya pertenece a una organización';
  end if;
  insert into public.profiles (id) values (v_uid) on conflict (id) do nothing;
  insert into public.organizations (name) values (trim(p_org_name)) returning id into v_org;
  insert into public.memberships (organization_id, user_id, role_key) values (v_org, v_uid, 'owner');
  return jsonb_build_object('organization_id', v_org, 'owner', p_email);
end $$;

-- ───────────────────────── permisos de ejecución

revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

grant execute on function
  private.org_ids(), private.owner_org_ids(), private.has_permission(uuid, text),
  private.business_ids(text), private.has_org_permission(uuid, text), private.org_ids_with(text)
to authenticated;

grant execute on function
  public.me(), public.update_profile(jsonb), public.update_organization(uuid, jsonb), public.save_business(jsonb),
  public.list_members(uuid), public.create_invitation(jsonb), public.revoke_invitation(uuid),
  public.accept_invitation(text), public.update_member_access(jsonb), public.set_exchange_rate(jsonb)
to authenticated;

grant execute on function public.invitation_preview(text) to service_role;
