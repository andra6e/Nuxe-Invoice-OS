-- Fase 8 · Portal de clientes. Una persona ajena al equipo ve solo las facturas de los clientes que se le vinculan.
-- No lee ninguna tabla: todo pasa por funciones portal_* con una lista cerrada de campos (PERMISSIONS §4).

-- ───────────────────────── acceso

create table public.client_users (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  client_id       uuid not null,
  user_id         uuid not null references auth.users(id) on delete cascade,
  access_status   text not null default 'active' check (access_status in ('active', 'revoked')),
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (client_id, user_id),
  foreign key (organization_id, client_id) references public.clients (organization_id, id) on delete restrict
);
create index client_users_user on public.client_users (user_id) where access_status = 'active';
create index client_users_org_client on public.client_users (organization_id, client_id);
create trigger touch before update on public.client_users for each row execute function private.touch_updated_at();
create trigger audit after insert or update or delete on public.client_users for each row execute function private.audit_row();

alter table public.client_users enable row level security;
revoke all on public.client_users from public, anon, authenticated;
grant select on public.client_users to authenticated;
create policy read_client_users on public.client_users for select to authenticated
  using (private.has_org_permission(organization_id, 'members.manage'));

-- Una invitación es de equipo (rol y negocios) o de cliente (un cliente y ningún negocio), nunca ambas cosas.
alter table public.invitations add column client_id uuid;
alter table public.invitations drop constraint invitations_role_key_check, drop constraint invitations_business_ids_check;
alter table public.invitations add constraint invitations_target check (
  (client_id is null and role_key in ('finance_manager', 'team_member') and cardinality(business_ids) between 1 and 50)
  or (client_id is not null and role_key = 'client_viewer' and cardinality(business_ids) = 0));
alter table public.invitations add foreign key (organization_id, client_id) references public.clients (organization_id, id) on delete restrict;
create index invitations_client on public.invitations (organization_id, client_id) where client_id is not null;

-- Clientes que la persona con sesión puede ver en el portal. Los clientes finales de una agencia no se heredan,
-- ni la factura de la agencia llega a su cliente final (X18).
create function private.portal_client_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select cu.client_id from public.client_users cu
  where cu.user_id = (select auth.uid()) and cu.access_status = 'active'
    and exists (select 1 from public.role_permissions rp where rp.role_key = 'client_viewer' and rp.permission_key = 'portal.read_own')
$$;

-- Suma `portal`: si la cuenta tiene acceso de cliente.
create or replace function public.me() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_uid uuid := private.require_session();
begin
  return jsonb_build_object(
    'user_id', v_uid,
    'email', (select email from auth.users where id = v_uid),
    'profile', (select jsonb_build_object('full_name', p.full_name, 'locale', p.locale, 'timezone', p.timezone, 'theme', p.theme)
                from public.profiles p where p.id = v_uid),
    'portal', exists (select 1 from private.portal_client_ids()),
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

-- Las invitaciones de clientes se ven en la ficha del cliente, no en Equipo.
create or replace function public.list_members(p_org uuid) returns jsonb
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
      from public.invitations i where i.organization_id = p_org and i.client_id is null and i.created_at > now() - interval '90 days'),
    'grantable_permissions', (select coalesce(jsonb_agg(jsonb_build_object('key', key, 'description', description) order by key), '[]'::jsonb)
                              from public.permissions where grantable)
  );
end $$;

-- Suma `client`: el cliente cuyas facturas verá.
create or replace function public.invitation_preview(p_token text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'organization', o.name, 'email', i.email, 'role', r.name, 'expires_at', i.expires_at,
    'user_exists', exists (select 1 from auth.users u where lower(u.email) = i.email),
    'client', (select c.name from public.clients c where c.id = i.client_id),
    'businesses', (select coalesce(jsonb_agg(b.name order by b.name), '[]'::jsonb) from public.businesses b where b.id = any (i.business_ids)),
    'status', case when i.revoked_at is not null then 'revoked' when i.accepted_at is not null then 'accepted'
                   when i.expires_at < now() then 'expired' else 'pending' end)
  from public.invitations i
  join public.organizations o on o.id = i.organization_id
  join public.roles r on r.key = i.role_key
  where p_token is not null and length(p_token) between 40 and 64
    and i.token_hash = sha256(convert_to(p_token, 'UTF8'))
$$;

-- Una invitación de cliente da acceso al portal, nunca una membresía.
create or replace function public.accept_invitation(p_token text) returns jsonb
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

  if i.client_id is not null then
    insert into public.client_users (organization_id, client_id, user_id, created_by)
    values (i.organization_id, i.client_id, v_uid, i.invited_by)
    on conflict (client_id, user_id) do update set access_status = 'active';
  else
    insert into public.memberships (organization_id, user_id, role_key)
    values (i.organization_id, v_uid, i.role_key)
    on conflict (organization_id, user_id) do update
      set status = 'active', role_key = case when public.memberships.role_key = 'owner' then 'owner' else excluded.role_key end;

    foreach v_b in array i.business_ids loop
      insert into public.business_members (organization_id, business_id, user_id, role_key)
      values (i.organization_id, v_b, v_uid, i.role_key)
      on conflict (business_id, user_id) do update set role_key = excluded.role_key, status = 'active';
    end loop;
  end if;

  perform set_config('app.audit_action', 'accept', true);
  update public.invitations set accepted_at = now(), accepted_by = v_uid where id = i.id;
  perform set_config('app.audit_action', '', true);
  return jsonb_build_object('organization_id', i.organization_id);
end $$;

-- ───────────────────────── administrar el acceso (Owner)

create function public.list_client_access(p_client uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_org uuid := (select organization_id from public.clients where id = p_client);
begin
  perform private.require_org_permission(v_org, 'members.manage');
  return jsonb_build_object(
    'users', (select coalesce(jsonb_agg(jsonb_build_object('user_id', cu.user_id, 'email', u.email, 'full_name', pr.full_name,
                                                           'status', cu.access_status, 'since', cu.created_at) order by u.email), '[]'::jsonb)
              from public.client_users cu join auth.users u on u.id = cu.user_id left join public.profiles pr on pr.id = cu.user_id
              where cu.client_id = p_client),
    'invitations', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'email', i.email, 'expires_at', i.expires_at) order by i.created_at desc), '[]'::jsonb)
                    from public.invitations i
                    where i.organization_id = v_org and i.client_id = p_client and i.accepted_at is null and i.revoked_at is null and i.expires_at > now()));
end $$;

-- Invita a una persona a ver las facturas de un cliente. Igual que en el equipo, el token se devuelve una sola vez.
create function public.invite_client_user(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  c public.clients; v_email text := lower(private.txt(p, 'email')); v_hours int := coalesce(private.txt(p, 'expires_in_hours')::int, 72);
  v_token text; v_id uuid;
begin
  select * into c from public.clients where id = private.txt(p, 'client_id')::uuid;
  perform private.require_org_permission(c.organization_id, 'members.manage');
  perform private.hit_rate_limit('invite:' || c.organization_id::text, 30, interval '1 hour');
  if c.status <> 'active' then raise exception 'El cliente está archivado'; end if;
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'El correo no es válido'; end if;
  if v_hours < 1 or v_hours > 336 then raise exception 'La invitación caduca entre 1 hora y 14 días'; end if;
  if exists (select 1 from public.memberships m join auth.users u on u.id = m.user_id
             where m.organization_id = c.organization_id and lower(u.email) = v_email) then
    raise exception 'Esa persona es de tu equipo. El portal es para clientes';
  end if;
  if exists (select 1 from public.client_users cu join auth.users u on u.id = cu.user_id
             where cu.client_id = c.id and cu.access_status = 'active' and lower(u.email) = v_email) then
    raise exception 'Esa persona ya tiene acceso';
  end if;

  perform set_config('app.audit_action', 'revoke', true);
  update public.invitations set revoked_at = now(), revoked_by = auth.uid()
  where client_id = c.id and email = v_email and accepted_at is null and revoked_at is null;
  perform set_config('app.audit_action', '', true);

  v_token := rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=');
  insert into public.invitations (organization_id, email, role_key, business_ids, client_id, token_hash, expires_at, invited_by)
  values (c.organization_id, v_email, 'client_viewer', '{}', c.id, sha256(convert_to(v_token, 'UTF8')), now() + make_interval(hours => v_hours), auth.uid())
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'email', v_email, 'token', v_token, 'expires_at', (select expires_at from public.invitations where id = v_id));
end $$;

create function public.set_client_access(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare cu public.client_users; v_status text := private.txt(p, 'status');
begin
  select * into cu from public.client_users
  where client_id = private.txt(p, 'client_id')::uuid and user_id = private.txt(p, 'user_id')::uuid for update;
  perform private.require_org_permission(cu.organization_id, 'members.manage');
  if v_status is null or v_status not in ('active', 'revoked') then raise exception 'El estado del acceso no es válido'; end if;
  update public.client_users set access_status = v_status where id = cu.id;
  return jsonb_build_object('user_id', cu.user_id, 'status', v_status);
end $$;

-- ───────────────────────── portal

-- Facturas emitidas o anuladas de los clientes propios. Los borradores no existen para el portal.
create function private.portal_invoices()
returns table (id uuid, client_id uuid, business_id uuid, currency text, dp int, status text, number text, issue_date date, due_date date,
               seq bigint, total numeric, paid numeric, balance numeric, overdue boolean)
language sql stable security definer set search_path = ''
as $$
  select i.id, i.client_id, i.business_id, i.currency::text, cur.decimal_places::int, i.status, i.invoice_number, i.issue_date, i.due_date,
         i.sequence_number::bigint, i.total, a.paid, case when i.status = 'issued' then i.total - a.paid else 0 end,
         coalesce(i.status = 'issued' and i.total - a.paid > 0 and i.due_date < private.today(i.organization_id), false)
  from public.invoices i join public.currencies cur on cur.code = i.currency
  cross join lateral (select private.invoice_applied(i.id) as paid) a
  where i.client_id in (select private.portal_client_ids()) and i.status in ('issued', 'void')
$$;

create function private.require_portal() returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_session();
  if not exists (select 1 from private.portal_client_ids()) then
    raise exception 'No tienes permiso para esta acción' using errcode = '42501', detail = 'portal.read_own';
  end if;
end $$;

-- Saldos por negocio y moneda (nunca sumados entre sí), facturas y pagos aplicados.
create function public.portal_list_invoices(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_status text := coalesce(private.txt(p, 'status'), 'all');
  v_client uuid := private.txt(p, 'client_id')::uuid;
  v_page   int  := greatest(coalesce(private.txt(p, 'page')::int, 1), 1);
begin
  perform private.require_portal();
  if v_status not in ('all', 'pending', 'overdue', 'paid') then raise exception 'El filtro de estado no es válido'; end if;
  return (
    with mine as materialized (
      select i.*, b.name as business_name, b.accent, c.name as client_name
      from private.portal_invoices() i join public.businesses b on b.id = i.business_id join public.clients c on c.id = i.client_id
      where v_client is null or i.client_id = v_client
    ), found as (
      select m.*, row_number() over (order by m.issue_date desc, m.seq desc, m.id) as ord from mine m
      where case v_status when 'pending' then m.status = 'issued' and m.balance > 0 when 'overdue' then m.overdue
                          when 'paid' then m.status = 'issued' and m.balance = 0 else true end)
    select jsonb_build_object(
      'organization', (select string_agg(distinct o.name, ' · ') from public.clients c join public.organizations o on o.id = c.organization_id
                       where c.id in (select private.portal_client_ids())),
      'clients', (select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) order by c.name) from public.clients c
                  where c.id in (select private.portal_client_ids())),
      'summary', (select coalesce(jsonb_agg(jsonb_build_object('business', s.business_name, 'accent', s.accent, 'currency', s.currency,
                    'billed', s.billed, 'paid', s.paid, 'balance', s.balance, 'overdue', s.overdue, 'pending_count', s.n) order by s.business_name, s.currency), '[]'::jsonb)
                  from (select business_name, accent, currency, round(sum(total), max(dp))::text as billed, round(sum(paid), max(dp))::text as paid,
                               round(sum(balance), max(dp))::text as balance, round(coalesce(sum(balance) filter (where mine.overdue), 0), max(dp))::text as overdue,
                               (count(*) filter (where balance > 0))::int as n
                        from mine where status = 'issued' group by business_id, business_name, accent, currency) s),
      'total', (select count(*)::int from found), 'page', v_page, 'page_size', 25,
      'items', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'number', f.number, 'business', f.business_name, 'accent', f.accent, 'client', f.client_name,
                  'status', f.status, 'overdue', f.overdue, 'issue_date', f.issue_date, 'due_date', f.due_date, 'currency', f.currency,
                  'total', round(f.total, f.dp)::text, 'paid', round(f.paid, f.dp)::text, 'balance', round(f.balance, f.dp)::text) order by f.ord), '[]'::jsonb)
                from found f where f.ord > (v_page - 1) * 25 and f.ord <= v_page * 25)));
end $$;

-- Pagos aplicados a las facturas propias: fecha, factura e importe. Ni método, ni referencia, ni notas, ni comisiones.
create function public.portal_list_payments(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_page int := greatest(coalesce(private.txt(p, 'page')::int, 1), 1); v_client uuid := private.txt(p, 'client_id')::uuid;
begin
  perform private.require_portal();
  return (
    with rows as materialized (
      select i.id, i.number, i.currency, i.dp, b.name as business_name, pay.payment_date, a.amount_applied,
             row_number() over (order by pay.payment_date desc, a.created_at desc, a.id) as ord
      from private.portal_invoices() i
      join public.payment_allocations a on a.invoice_id = i.id and a.status = 'active'
      join public.payments pay on pay.id = a.payment_id and pay.status = 'confirmed'
      join public.businesses b on b.id = i.business_id
      where v_client is null or i.client_id = v_client)
    select jsonb_build_object('total', count(*)::int, 'page', v_page, 'page_size', 25,
      'items', coalesce(jsonb_agg(jsonb_build_object('invoice_id', r.id, 'invoice_number', r.number, 'business', r.business_name, 'date', r.payment_date,
                 'amount', round(r.amount_applied, r.dp)::text, 'currency', r.currency) order by r.ord)
                 filter (where r.ord > (v_page - 1) * 25 and r.ord <= v_page * 25), '[]'::jsonb))
    from rows r);
end $$;

-- Una factura propia: el documento emitido (el mismo del PDF), su saldo y los pagos aplicados.
-- Ajena, en borrador o inexistente responde igual (A12).
create function public.portal_invoice(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare r jsonb;
begin
  perform private.require_portal();
  select jsonb_build_object('id', i.id, 'status', i.status, 'overdue', i.overdue, 'paid', round(i.paid, i.dp)::text, 'balance', round(i.balance, i.dp)::text,
    'document', (select s.payload from public.invoices v join public.invoice_snapshots s on s.id = v.current_snapshot_id where v.id = i.id),
    'payments', (select coalesce(jsonb_agg(jsonb_build_object('date', pay.payment_date, 'amount', round(a.amount_applied, i.dp)::text) order by pay.payment_date, a.created_at), '[]'::jsonb)
                 from public.payment_allocations a join public.payments pay on pay.id = a.payment_id and pay.status = 'confirmed'
                 where a.invoice_id = i.id and a.status = 'active'))
  into r from private.portal_invoices() i where i.id = p_id;
  if r is null then raise exception 'Esa factura no existe o no tienes acceso' using errcode = '42501'; end if;
  return r;
end $$;

-- ───────────────────────── permisos de ejecución

revoke execute on function
  private.portal_client_ids(), private.portal_invoices(), private.require_portal(),
  public.list_client_access(uuid), public.invite_client_user(jsonb), public.set_client_access(jsonb),
  public.portal_list_invoices(jsonb), public.portal_list_payments(jsonb), public.portal_invoice(uuid)
from public, anon, authenticated;

grant execute on function
  public.list_client_access(uuid), public.invite_client_user(jsonb), public.set_client_access(jsonb),
  public.portal_list_invoices(jsonb), public.portal_list_payments(jsonb), public.portal_invoice(uuid)
to authenticated;
