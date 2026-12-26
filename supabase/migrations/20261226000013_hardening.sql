-- Fase 9: límites de peticiones para lo que no pasa por una RPC con sesión (login, recuperación, PDF y
-- comprobantes) y consulta de la auditoría.

-- ───────────────────────── límites de peticiones

-- Devuelve false si el sujeto superó el límite de esa operación. Solo la llama el servidor.
-- El sujeto (correo, IP o usuario) se guarda como hash: la tabla no acumula datos personales.
create function public.allow_request(p_kind text, p_subject text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare v_max int; v_window interval;
begin
  case p_kind
    when 'login'    then v_max := 10; v_window := interval '15 minutes';  -- correo + IP
    when 'login_ip' then v_max := 60; v_window := interval '15 minutes';
    when 'reset'    then v_max := 3;  v_window := interval '1 hour';      -- correo
    when 'reset_ip' then v_max := 15; v_window := interval '1 hour';
    when 'document' then v_max := 60; v_window := interval '10 minutes';  -- usuario o IP
    when 'receipt'  then v_max := 60; v_window := interval '10 minutes';  -- usuario
    else raise exception 'Operación desconocida: %', p_kind;
  end case;
  delete from private.rate_limits where window_start < now() - interval '2 days';
  begin
    perform private.hit_rate_limit(
      p_kind || ':' || encode(sha256(convert_to(coalesce(p_subject, '?'), 'UTF8')), 'hex'), v_max, v_window);
  exception when raise_exception then
    return false;
  end;
  return true;
end $$;

-- ───────────────────────── auditoría

-- Registro filtrable con los campos que cambiaron. Ve todo el Owner; con audit.read, solo sus negocios.
create function public.list_audit_logs(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_org    uuid := private.txt(p, 'organization_id')::uuid;
  v_bus    uuid := private.txt(p, 'business_id')::uuid;
  v_entity text := private.txt(p, 'entity_type');
  v_action text := private.txt(p, 'action');
  v_from   date := private.date_input(p, 'from', 'La fecha inicial');
  v_to     date := private.date_input(p, 'to', 'La fecha final');
  v_page   int  := greatest(coalesce(private.txt(p, 'page')::int, 1), 1);
  v_size   int  := coalesce(private.txt(p, 'page_size')::int, 25);
  v_owner  boolean;
  v_ids    uuid[];
  v_tz     text;
  v_total  int;
  v_items  jsonb;
begin
  perform private.require_session();
  if v_size not in (10, 25, 50) then v_size := 25; end if;
  v_owner := exists (select 1 from private.owner_org_ids() o where o = v_org);
  v_ids := array(select id from public.businesses
                 where organization_id = v_org and id in (select private.business_ids('audit.read')));
  if not v_owner and cardinality(v_ids) = 0 then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'audit.read';
  end if;
  select timezone into v_tz from public.organizations where id = v_org;

  with base as (
    select a.id, a.business_id, a.actor_user_id, a.action, a.entity_type, a.entity_id, a.reason, a.created_at
    from public.audit_logs a
    where a.organization_id = v_org
      and (v_owner or a.business_id = any (v_ids))
      and (v_bus is null or a.business_id = v_bus)
      and (v_entity is null or a.entity_type = v_entity)
      and (v_action is null or a.action = v_action)
      and (v_from is null or a.created_at >= v_from::timestamp at time zone v_tz)
      and (v_to is null or a.created_at < (v_to + 1)::timestamp at time zone v_tz)
  ), page as (
    select * from base order by created_at desc, id desc limit v_size offset (v_page - 1) * v_size
  )
  select
    (select count(*)::int from base),
    (select coalesce(jsonb_agg(jsonb_build_object(
        'id', g.id, 'business_id', g.business_id, 'action', g.action, 'entity_type', g.entity_type,
        'entity_id', g.entity_id, 'reason', g.reason, 'created_at', g.created_at,
        'actor', case when g.actor_user_id is not null then coalesce(pr.full_name, u.email) end,
        'label', left(coalesce(x.v->>'invoice_number', x.v->>'name', x.v->>'description', x.v->>'email',
                               case when x.v ? 'quote' then (x.v->>'base') || ' → ' || (x.v->>'quote') end), 160),
        'amount', coalesce(x.v->>'total', x.v->>'amount', x.v->>'amount_applied'), 'currency', x.v->>'currency',
        'changes', case when g.action <> 'insert' and l.old_values is not null and l.new_values is not null then
          (select coalesce(jsonb_agg(jsonb_build_object('field', n.key,
                                       -- los datos bancarios no se repiten aquí: basta saber que cambiaron
                                       'old', case when n.key <> 'payment_instructions' then left(o.value, 120) end,
                                       'new', case when n.key <> 'payment_instructions' then left(n.value, 120) end)
                                     order by n.key), '[]'::jsonb)
           from jsonb_each_text(l.new_values) n
           join jsonb_each_text(l.old_values) o on o.key = n.key
           where n.value is distinct from o.value and n.key not in ('updated_at', 'updated_by')) else '[]'::jsonb end
      ) order by g.created_at desc, g.id desc), '[]'::jsonb)
     from page g
     join public.audit_logs l on l.id = g.id
     cross join lateral (select coalesce(l.new_values, l.old_values, '{}'::jsonb) as v) x
     left join public.profiles pr on pr.id = g.actor_user_id
     left join auth.users u on u.id = g.actor_user_id)
  into v_total, v_items;

  return jsonb_build_object('total', v_total, 'page', v_page, 'page_size', v_size, 'items', v_items);
end $$;

-- ───────────────────────── permisos

revoke all on function public.allow_request(text, text), public.list_audit_logs(jsonb) from public, anon, authenticated;
grant execute on function public.allow_request(text, text) to service_role;
grant execute on function public.list_audit_logs(jsonb) to authenticated;
