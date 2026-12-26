/**
 * SQL que carga una copia en una base vacía con las migraciones ya aplicadas. Se niega si ya hay organizaciones.
 * Los datos van como un literal JSON y cada tabla los lee con sus propios tipos.
 */
export function restoreSql(raw) {
  if (raw.includes('$copia$')) throw new Error('La copia contiene el delimitador reservado $copia$')
  return `begin;
do $$ begin
  if exists (select 1 from public.organizations) then
    raise exception 'Esta base ya tiene datos: la copia solo se restaura en un proyecto vacío';
  end if;
end $$;
set local session_replication_role = replica;  -- sin triggers: se cargan las filas tal como estaban
create temp table copia on commit drop as select $copia$${raw}$copia$::jsonb as j;
do $$
declare t text; cols text; faltan text;
begin
  select string_agg(k, ', ') into faltan from copia, jsonb_object_keys(j->'tables') k
  where to_regclass('public.' || quote_ident(k)) is null;
  if faltan is not null then raise exception 'Faltan tablas: % (aplica antes todas las migraciones)', faltan; end if;
  if exists (select 1 from copia, jsonb_array_elements(j->'users') u
             where not exists (select 1 from auth.users a where a.id = (u->>'id')::uuid)) then
    raise exception 'Crea antes los usuarios de la copia con su mismo identificador';
  end if;
  execute (select 'truncate ' || string_agg(format('public.%I', k), ', ') from copia, jsonb_object_keys(j->'tables') k);
  for t in select jsonb_object_keys(j->'tables') from copia loop
    -- Solo las columnas de la copia: las que añadió una migración posterior toman su valor por defecto.
    select string_agg(quote_ident(k), ', ') into cols from copia, jsonb_object_keys(j->'tables'->t->0) k;
    continue when cols is null;
    execute format('insert into public.%1$I (%2$s) overriding system value
                    select %2$s from copia, jsonb_populate_recordset(null::public.%1$I, j->''tables''->%1$L) r', t, cols);
  end loop;
end $$;
select setval(pg_get_serial_sequence('public.audit_logs', 'id'), (select coalesce(max(id), 0) + 1 from public.audit_logs), false);
commit;
`
}
