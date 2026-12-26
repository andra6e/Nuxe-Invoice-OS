-- Compartir facturas (D-093): mensajes por negocio, actividad de cada factura y envío por correo.
--   - Copiar un mensaje o abrir WhatsApp se anota como lo que es; nunca como un envío.
--   - Solo el servidor, con la respuesta del proveedor, puede dar un correo por enviado o fallido.

-- ───────────────────────── actividad de una factura

create table public.invoice_activity (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  business_id     uuid not null,
  invoice_id      uuid not null,
  kind            text not null check (kind in ('pdf_downloaded', 'png_downloaded', 'message_copied', 'whatsapp_opened',
                                                'mail_opened', 'file_shared', 'email')),
  channel         text check (channel in ('whatsapp', 'email')),
  recipient       text check (length(recipient) <= 254),
  -- Un correo empieza en `sending`. Lo demás ya ocurrió cuando se anota.
  status          text not null default 'done' check (status in ('done', 'sending', 'sent', 'failed')),
  subject         text check (length(subject) <= 200),
  provider_id     text check (length(provider_id) <= 200),
  error           text check (length(error) <= 300),
  idempotency_key uuid,
  created_by      uuid references auth.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  finished_at     timestamptz,
  check ((kind = 'email') = (status <> 'done')),
  check (status <> 'sent' or provider_id is not null),
  check (status <> 'failed' or error is not null),
  -- Solo se elimina una factura que nunca se emitió: su actividad se va con ella.
  foreign key (business_id, invoice_id) references public.invoices (business_id, id) on delete cascade
);
create index invoice_activity_invoice on public.invoice_activity (invoice_id, created_at desc);
create unique index invoice_activity_key on public.invoice_activity (created_by, idempotency_key) where idempotency_key is not null;

-- Lo anotado no se reescribe: un correo en proceso se resuelve una sola vez.
create function private.guard_invoice_activity() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if old.status = 'sending' and new.status in ('sent', 'failed')
     and (to_jsonb(new) - array['status', 'provider_id', 'error', 'finished_at'])
       = (to_jsonb(old) - array['status', 'provider_id', 'error', 'finished_at']) then
    return new;
  end if;
  -- Al borrar una cuenta, su actividad se conserva sin autor.
  if new.created_by is null and (to_jsonb(new) - 'created_by') = (to_jsonb(old) - 'created_by') then return new; end if;
  raise exception 'La actividad de una factura no se modifica';
end $$;
create trigger guard before update on public.invoice_activity for each row execute function private.guard_invoice_activity();

alter table public.invoice_activity enable row level security;
create policy read_invoice_activity on public.invoice_activity for select to authenticated
  using (business_id in (select private.business_ids('invoices.read_amounts')));
revoke all on public.invoice_activity from public, anon, authenticated;
grant select on public.invoice_activity to authenticated;

create function public.list_invoice_activity(p_invoice uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare v_business uuid;
begin
  perform private.require_session();
  select business_id into v_business from public.invoices where id = p_invoice;
  if v_business is null or not private.has_permission(v_business, 'invoices.read_amounts') then
    raise exception 'Esa factura no existe o no tienes acceso' using errcode = '42501';
  end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', a.id, 'kind', a.kind, 'channel', a.channel, 'recipient', a.recipient, 'error', a.error,
      -- Un correo que nadie resolvió en 5 minutos no se da por enviado ni por fallido.
      'status', case when a.status = 'sending' and a.created_at < now() - interval '5 minutes' then 'unknown' else a.status end,
      'provider_id', a.provider_id, 'at', a.created_at,
      'by', coalesce(nullif(btrim(p.full_name), ''), u.email)
    ) order by a.created_at desc, a.id), '[]'::jsonb)
    from (select * from public.invoice_activity where invoice_id = p_invoice order by created_at desc limit 200) a
    left join public.profiles p on p.id = a.created_by
    left join auth.users u on u.id = a.created_by);
end $$;

-- p: invoice_id, kind, channel, recipient. Anota algo que la persona hizo; el correo tiene su propio camino.
create function public.log_invoice_activity(p jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
declare i public.invoices; v_kind text := private.txt(p, 'kind');
begin
  perform private.require_session();
  select * into i from public.invoices where id = private.txt(p, 'invoice_id')::uuid;
  if i.id is null or not private.has_permission(i.business_id, 'invoices.read_amounts')
     or not private.has_permission(i.business_id, case when v_kind in ('pdf_downloaded', 'png_downloaded')
                                                       then 'documents.download' else 'invoices.share_public' end) then
    raise exception 'Esa factura no existe o no tienes acceso' using errcode = '42501';
  end if;
  if v_kind is null or v_kind not in ('pdf_downloaded', 'png_downloaded', 'message_copied', 'whatsapp_opened', 'mail_opened', 'file_shared') then
    raise exception 'Esa actividad no es válida';
  end if;
  if v_kind in ('whatsapp_opened', 'mail_opened', 'file_shared') and i.status <> 'issued' then
    raise exception 'Emite la factura antes de compartirla';
  end if;
  perform private.hit_rate_limit('activity:' || auth.uid(), 300, interval '1 hour');
  insert into public.invoice_activity (organization_id, business_id, invoice_id, kind, channel, recipient, created_by)
  values (i.organization_id, i.business_id, i.id, v_kind, private.txt(p, 'channel'), left(private.txt(p, 'recipient'), 254), auth.uid());
end $$;

-- ───────────────────────── correo

-- Reserva el envío. p: invoice_id, to, subject, again (true = ya se envió a esa dirección y se repite a propósito), idempotency_key.
-- `fresh` es true solo la primera vez: quien repite la misma clave recibe lo que pasó, y no se envía otro correo.
create function public.start_invoice_email(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  i      public.invoices;
  a      public.invoice_activity;
  v_key  uuid := private.txt(p, 'idempotency_key')::uuid;
  v_to   text := lower(private.txt(p, 'to'));
  v_subj text := private.txt(p, 'subject');
begin
  perform private.require_session();
  -- Bloquear la factura pone en fila dos envíos simultáneos.
  select * into i from public.invoices where id = private.txt(p, 'invoice_id')::uuid for update;
  if i.id is null or not (private.has_permission(i.business_id, 'invoices.read_amounts')
                          and private.has_permission(i.business_id, 'invoices.share_public')) then
    raise exception 'Esa factura no existe o no tienes permiso para enviarla' using errcode = '42501';
  end if;
  if v_key is null then raise exception 'Recarga la página e inténtalo de nuevo'; end if;
  select * into a from public.invoice_activity where created_by = auth.uid() and idempotency_key = v_key;
  if a.id is not null then
    if a.invoice_id <> i.id or a.recipient is distinct from v_to then
      raise exception 'Esta operación ya se envió con otros datos. Recarga la página e inténtalo de nuevo';
    end if;
    return jsonb_build_object('id', a.id, 'status', a.status, 'error', a.error, 'fresh', false);
  end if;

  if i.status <> 'issued' then raise exception 'Emite la factura antes de enviarla'; end if;
  if v_to is null or length(v_to) > 254 or v_to !~ '^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$' then raise exception 'El correo no es válido'; end if;
  if v_subj is null then raise exception 'Escribe el asunto'; end if;
  if length(v_subj) > 200 then raise exception 'El asunto admite hasta 200 caracteres'; end if;
  if exists (select 1 from public.invoice_activity where invoice_id = i.id and kind = 'email' and recipient = v_to
             and status = 'sending' and created_at > now() - interval '5 minutes') then
    raise exception 'Ya se está enviando a esa dirección. Espera un momento';
  end if;
  if not coalesce((p->>'again')::boolean, false)
     and exists (select 1 from public.invoice_activity where invoice_id = i.id and kind = 'email' and recipient = v_to and status = 'sent') then
    raise exception 'Esta factura ya se envió a esa dirección';
  end if;
  perform private.hit_rate_limit('invoice_email:' || auth.uid(), 40, interval '1 hour');

  insert into public.invoice_activity (organization_id, business_id, invoice_id, kind, channel, recipient, status, subject, idempotency_key, created_by)
  values (i.organization_id, i.business_id, i.id, 'email', 'email', v_to, 'sending', v_subj, v_key, auth.uid())
  returning * into a;
  return jsonb_build_object('id', a.id, 'status', a.status, 'error', null, 'fresh', true);
end $$;

-- Resultado que dio el proveedor. Solo la llama el servidor: nadie puede marcar un correo como enviado a mano.
create function public.finish_invoice_email(p_id uuid, p_provider_id text, p_error text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.invoice_activity set
    status = case when nullif(btrim(p_provider_id), '') is null then 'failed' else 'sent' end,
    provider_id = nullif(btrim(p_provider_id), ''),
    error = case when nullif(btrim(p_provider_id), '') is null then left(coalesce(nullif(btrim(p_error), ''), 'Sin detalle'), 300) end,
    finished_at = now()
  where id = p_id and status = 'sending';
  if not found then raise exception 'Ese envío no está en proceso'; end if;
end $$;

-- ───────────────────────── mensajes de cada negocio

-- Se guardan en businesses.settings. Lo que falta usa el texto original de la aplicación.
create or replace function private.business_json(b public.businesses) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', b.id, 'organization_id', b.organization_id, 'name', b.name, 'slug', b.slug, 'kind', b.kind,
    'legal_name', b.legal_name, 'tax_id', b.tax_id, 'address', b.address, 'email', b.email, 'phone', b.phone,
    'accent', b.accent, 'base_currency', b.base_currency, 'invoice_prefix', b.invoice_prefix,
    'default_due_days', b.default_due_days, 'default_terms', b.default_terms,
    'payment_instructions', b.payment_instructions, 'active', b.active,
    'messages', coalesce(b.settings->'messages', '{}'::jsonb),
    'permissions', (select coalesce(jsonb_agg(p.key order by p.key), '[]'::jsonb)
                    from public.permissions p where private.has_permission(b.id, p.key)))
$$;

-- p: business_id, whatsapp, email_subject, email_body. Vacío = el original.
create function public.save_invoice_messages(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare b public.businesses; v jsonb;
begin
  perform private.require_session();
  select * into b from public.businesses where id = private.txt(p, 'business_id')::uuid for update;
  perform private.require_permission(b.id, 'business.settings');
  if length(private.txt(p, 'whatsapp')) > 1500 then raise exception 'El mensaje de WhatsApp admite hasta 1500 caracteres'; end if;
  if length(private.txt(p, 'email_subject')) > 200 then raise exception 'El asunto admite hasta 200 caracteres'; end if;
  if private.txt(p, 'email_subject') ~ '[\r\n]' then raise exception 'El asunto va en una sola línea'; end if;
  if length(private.txt(p, 'email_body')) > 5000 then raise exception 'El correo admite hasta 5000 caracteres'; end if;
  v := jsonb_strip_nulls(jsonb_build_object('whatsapp', private.txt(p, 'whatsapp'),
         'email_subject', private.txt(p, 'email_subject'), 'email_body', private.txt(p, 'email_body')));
  perform set_config('app.audit_reason', 'Mensajes de factura', true);
  update public.businesses set settings = jsonb_set(settings, '{messages}', v) where id = b.id;
  perform set_config('app.audit_reason', '', true);
  return v;
end $$;

-- ───────────────────────── permisos de ejecución

revoke execute on function
  private.guard_invoice_activity(), public.list_invoice_activity(uuid), public.log_invoice_activity(jsonb),
  public.start_invoice_email(jsonb), public.finish_invoice_email(uuid, text, text), public.save_invoice_messages(jsonb)
from public, anon, authenticated;
grant execute on function
  public.list_invoice_activity(uuid), public.log_invoice_activity(jsonb), public.start_invoice_email(jsonb), public.save_invoice_messages(jsonb)
to authenticated;
grant execute on function public.finish_invoice_email(uuid, text, text) to service_role;
