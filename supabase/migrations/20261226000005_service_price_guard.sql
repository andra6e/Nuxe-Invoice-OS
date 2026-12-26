-- Sistema Financiero 2027 · Fase 2 · Precio sugerido protegido
-- save_service rechaza cambios de precio o moneda de quien no tiene services.read.

-- Crea (con business_id) o actualiza (con id) solo los campos enviados.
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
    s.id := gen_random_uuid(); s.category := 'other'; s.unit := 'unit'; s.active := true;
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

revoke execute on function public.save_service(jsonb) from public, anon;
grant execute on function public.save_service(jsonb) to authenticated;
