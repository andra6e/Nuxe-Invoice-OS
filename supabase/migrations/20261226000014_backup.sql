-- Fase 9: exportación para las copias de seguridad (el plan gratuito de Supabase no las hace, D-024).

-- Todo el contenido en una sola consulta. Es `stable`: cada tabla se lee con la misma instantánea, así que una
-- operación simultánea entra completa o no entra. Los usuarios van sin contraseña. Solo la llama el servidor.
create function public.export_data() returns jsonb
language plpgsql stable security definer set search_path = '' set statement_timeout = '60s'
as $$
declare
  t        text;
  v_rows   jsonb;
  v_tables jsonb := '{}';
  v_files  jsonb := '[]';
  v_users  jsonb;
begin
  for t in select c.relname from pg_catalog.pg_class c
           where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' order by c.relname loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x) order by to_jsonb(x)::text), ''[]''::jsonb) from public.%I x', t)
      into v_rows;
    v_tables := v_tables || jsonb_build_object(t, v_rows);
  end loop;
  select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'email', u.email) order by u.id), '[]'::jsonb)
    into v_users from auth.users u;
  if to_regclass('storage.objects') is not null then
    execute $q$select coalesce(jsonb_agg(jsonb_build_object('bucket', o.bucket_id, 'path', o.name,
                 'size', (o.metadata->>'size')::bigint, 'created_at', o.created_at) order by o.bucket_id, o.name), '[]'::jsonb)
               from storage.objects o$q$ into v_files;
  end if;
  return jsonb_build_object('format', 1, 'exported_at', now(), 'tables', v_tables, 'users', v_users, 'files', v_files);
end $$;

revoke all on function public.export_data() from public, anon, authenticated;
grant execute on function public.export_data() to service_role;
