-- Edición rápida de una factura: estado, número, total, pagado y por cobrar (D-091).
-- Todo pasa por edit_invoice: comprueba permisos y que nadie la haya cambiado entretanto, y queda en la auditoría.
--   - Cambiar lo pagado es registrar o anular cobros: nunca se escribe un saldo a mano.
--   - Corregir una factura emitida crea una versión nueva del documento; las anteriores se conservan.
--   - Una factura sin enviar puede llevar ya su número: al emitirla se respeta.

-- ───────────────────────── plazo de pago: 30 días (D-092)

alter table public.businesses alter column default_due_days set default 30;
-- Solo cambia lo que se propone en facturas nuevas; ninguna factura existente se toca.
update public.businesses set default_due_days = 30 where default_due_days = 15;
-- Un negocio nuevo sin plazo indicado también: en save_business solo cambia esa cifra.
do $$
declare v text := pg_get_functiondef('public.save_business(jsonb)'::regprocedure);
begin
  if position('b.default_due_days := 15;' in v) = 0 then raise exception 'save_business no es la esperada'; end if;
  execute replace(v, 'b.default_due_days := 15;', 'b.default_due_days := 30;');
end $$;

-- ───────────────────────── número reservado

do $$
declare c text;
begin
  select conname into strict c from pg_constraint
  where conrelid = 'public.invoices'::regclass and contype = 'c'
    and pg_get_constraintdef(oid) like '%draft%' and pg_get_constraintdef(oid) like '%invoice_number IS NULL%';
  execute format('alter table public.invoices drop constraint %I', c);
end $$;
alter table public.invoices add constraint invoices_number_complete check ((invoice_number is null) = (sequence_number is null));

-- ───────────────────────── protecciones: la corrección es la única excepción

-- `app.invoice_correction` solo lo pone edit_invoice, para su factura y dentro de su transacción.
create function private.correcting(p_invoice uuid) returns boolean
language sql stable set search_path = ''
as $$ select coalesce(current_setting('app.invoice_correction', true), '') = p_invoice::text $$;

create or replace function private.guard_invoice() returns trigger
language plpgsql set search_path = ''
as $$
declare
  v_fix text[] := array['status', 'invoice_number', 'sequence_number', 'subtotal', 'invoice_discount', 'discount_total', 'total',
                        'version', 'current_snapshot_id', 'issued_at', 'issued_by', 'voided_at', 'voided_by', 'void_reason', 'updated_at'];
begin
  if tg_op = 'DELETE' then
    if old.status <> 'draft' then raise exception 'Una factura emitida no se elimina: se anula'; end if;
    if exists (select 1 from public.invoice_snapshots where invoice_id = old.id) then
      raise exception 'Esta factura ya se envió una vez y no se elimina: pásala a Pendiente y anúlala';
    end if;
    return old;
  end if;
  if old.status = 'draft' then
    if new.status = 'void' then raise exception 'Un borrador no se anula: se elimina'; end if;
    return new;
  end if;
  if coalesce(current_setting('app.invoice_correction', true), '') = old.id::text and old.import_reverted_at is null
     and ((old.status = 'issued' and new.status in ('issued', 'draft')) or (old.status = 'void' and new.status = 'issued'))
     and (to_jsonb(new) - v_fix) = (to_jsonb(old) - v_fix) then
    return new;
  end if;
  if old.status = 'issued' and new.status = 'void' and (new.import_reverted_at is null or old.import_batch_id is not null)
     and (to_jsonb(new) - array['status', 'voided_at', 'voided_by', 'void_reason', 'updated_at', 'import_reverted_at'])
       = (to_jsonb(old) - array['status', 'voided_at', 'voided_by', 'void_reason', 'updated_at', 'import_reverted_at']) then
    return new;
  end if;
  if old.status = 'void' and old.import_batch_id is not null and old.import_reverted_at is null
     and (to_jsonb(new) - array['import_reverted_at', 'updated_at']) = (to_jsonb(old) - array['import_reverted_at', 'updated_at']) then
    return new;
  end if;
  if old.current_snapshot_id is null and new.current_snapshot_id is not null
     and (to_jsonb(new) - array['current_snapshot_id', 'updated_at'])
       = (to_jsonb(old) - array['current_snapshot_id', 'updated_at']) then
    return new;
  end if;
  raise exception 'Una factura emitida no se puede modificar';
end $$;

create or replace function private.guard_invoice_lines() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op <> 'INSERT' and not private.correcting(old.invoice_id)
     and exists (select 1 from public.invoices where id = old.invoice_id and status <> 'draft') then
    raise exception 'Las líneas de una factura emitida no se pueden modificar';
  end if;
  if tg_op <> 'DELETE' and not private.correcting(new.invoice_id)
     and exists (select 1 from public.invoices where id = new.invoice_id and status <> 'draft') then
    raise exception 'Las líneas de una factura emitida no se pueden modificar';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;

-- Congela el documento tal como está ahora en una versión nueva.
create function private.snapshot_invoice(p_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare i public.invoices; v_doc jsonb; v_snap uuid := gen_random_uuid();
begin
  select * into i from public.invoices where id = p_id;
  v_doc := private.invoice_document(i);
  insert into public.invoice_snapshots (id, organization_id, business_id, invoice_id, version, payload, content_sha256, created_by)
  values (v_snap, i.organization_id, i.business_id, i.id,
          (select coalesce(max(version), 0) + 1 from public.invoice_snapshots where invoice_id = i.id),
          v_doc, sha256(convert_to(v_doc::text, 'UTF8')), auth.uid());
  update public.invoices set current_snapshot_id = v_snap where id = i.id;
end $$;

-- ───────────────────────── numeración

-- El primer número libre desde p_from. La fila de la secuencia ya está bloqueada.
create function private.free_number(p_business uuid, p_from int) returns int
language plpgsql stable security definer set search_path = ''
as $$
declare n int := p_from;
begin
  while exists (select 1 from public.invoices where business_id = p_business and sequence_number = n and import_reverted_at is null) loop
    n := n + 1;
  end loop;
  return n;
end $$;

create function private.lock_sequence(b public.businesses) returns int
language plpgsql security definer set search_path = ''
as $$
declare n int;
begin
  insert into public.invoice_sequences (business_id, organization_id)
  values (b.id, b.organization_id) on conflict (business_id) do nothing;
  select next_number into n from public.invoice_sequences where business_id = b.id for update;
  return n;
end $$;

-- Igual que antes, y además respeta el número reservado, salta los que ya están en uso y admite volver a emitir.
create or replace function public.issue_invoice(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  i      public.invoices;
  b      public.businesses;
  v_key  uuid := private.txt(p, 'idempotency_key')::uuid;
  v_prev jsonb;
  v_n    int;
begin
  perform private.require_session();
  select * into i from public.invoices where id = private.txt(p, 'invoice_id')::uuid for update;
  if i.id is null or not private.has_permission(i.business_id, 'invoices.issue') then
    raise exception 'Esa factura no existe o no tienes permiso para emitirla' using errcode = '42501';
  end if;
  v_prev := private.idem_begin(v_key, 'issue_invoice', p);
  if v_prev is not null then return v_prev; end if;
  if i.status <> 'draft' then raise exception 'Esta factura ya no es un borrador'; end if;
  if private.txt(p, 'version') is distinct from i.version::text then
    raise exception 'Este borrador cambió desde que lo abriste. Revísalo antes de emitir';
  end if;

  select * into b from public.businesses where id = i.business_id;
  if not b.active then raise exception 'El negocio está inactivo: no se pueden emitir facturas'; end if;
  if not exists (select 1 from public.invoice_items where invoice_id = i.id) then
    raise exception 'Agrega al menos una línea antes de emitir';
  end if;
  if i.total <= 0 then raise exception 'El total tiene que ser mayor que cero para emitir'; end if;
  if not exists (select 1 from public.business_clients where business_id = i.business_id and client_id = i.client_id) then
    raise exception 'El cliente ya no pertenece a este negocio';
  end if;
  if exists (select 1 from public.invoice_items it where it.invoice_id = i.id and it.end_client_id is not null
             and not exists (select 1 from public.agency_clients ac
                             where ac.agency_id = i.client_id and ac.end_client_id = it.end_client_id)) then
    raise exception 'Hay líneas con un cliente final que no es de esta agencia';
  end if;

  i.issue_date := coalesce(i.issue_date, private.today(i.organization_id));
  i.due_date := coalesce(i.due_date, i.issue_date + b.default_due_days);
  if i.due_date < i.issue_date then raise exception 'El vencimiento no puede ser anterior a la emisión'; end if;

  if i.invoice_number is null then
    v_n := private.free_number(b.id, private.lock_sequence(b));
    update public.invoice_sequences set next_number = v_n + 1 where business_id = b.id;
    i.sequence_number := v_n;
    i.invoice_number := b.invoice_prefix || '-' || lpad(v_n::text, greatest(3, length(v_n::text)), '0');
  end if;

  perform set_config('app.audit_reason', 'Emisión', true);
  update public.invoices set status = 'issued', invoice_number = i.invoice_number, sequence_number = i.sequence_number,
    issue_date = i.issue_date, due_date = i.due_date, issued_at = now(), issued_by = auth.uid()
  where id = i.id;
  perform private.snapshot_invoice(i.id);
  perform set_config('app.audit_reason', '', true);

  return private.idem_end(v_key, jsonb_build_object('id', i.id, 'number', i.invoice_number));
end $$;

-- ───────────────────────── cambios de una celda

-- «177» o «INV-177». Vacío solo en una factura sin enviar: vuelve a quedar sin número.
create function private.edit_number(i public.invoices, b public.businesses, p_value text) returns void
language plpgsql security definer set search_path = ''
as $$
declare v text := upper(regexp_replace(coalesce(p_value, ''), '\s', '', 'g')); n int; v_next int; v_number text;
begin
  if i.status = 'void' then raise exception 'Una factura anulada conserva su número'; end if;
  if v = '' then
    if i.status <> 'draft' then raise exception 'Una factura emitida lleva siempre número'; end if;
    update public.invoices set invoice_number = null, sequence_number = null, version = version + 1 where id = i.id;
    return;
  end if;
  if left(v, length(b.invoice_prefix)) = b.invoice_prefix then v := ltrim(substr(v, length(b.invoice_prefix) + 1), '-'); end if;
  if v !~ '^0*[1-9]\d{0,6}$' then
    raise exception 'Escribe un número como %-%', b.invoice_prefix, lpad(greatest(coalesce(i.sequence_number, 1), 1)::text, 3, '0');
  end if;
  n := v::int;
  if n = i.sequence_number then return; end if;
  v_next := private.lock_sequence(b);
  v_number := b.invoice_prefix || '-' || lpad(n::text, greatest(3, length(n::text)), '0');
  if exists (select 1 from public.invoices x where x.business_id = b.id and x.id <> i.id and x.import_reverted_at is null
             and (x.sequence_number = n or x.invoice_number = v_number)) then
    raise exception 'El número % ya lo tiene otra factura', v_number;
  end if;
  update public.invoices set invoice_number = v_number, sequence_number = n, version = version + 1 where id = i.id;
  -- El siguiente número propuesto sigue estando libre.
  update public.invoice_sequences set next_number = private.free_number(b.id, v_next)
  where business_id = b.id and next_number <> private.free_number(b.id, v_next);
end $$;

-- Con una sola línea cambia su precio. Con varias, ninguna se altera: la diferencia queda a la vista,
-- como descuento si baja o en una línea «Ajuste» si sube.
create function private.edit_total(i public.invoices, p_total numeric, p_paid numeric, d int) returns void
language plpgsql security definer set search_path = ''
as $$
declare it public.invoice_items; v_n int; v_base numeric; v_price numeric; v_adj uuid; v_diff numeric; v_disc numeric := 0;
begin
  if i.status = 'void' then raise exception 'Una factura anulada no se cambia'; end if;
  if p_total is null or p_total <= 0 then raise exception 'El total tiene que ser mayor que cero'; end if;
  if p_total = i.total then return; end if;
  if p_total < p_paid then
    raise exception 'Ya tiene % % pagados: el total no puede ser menor', to_char(p_paid, 'FM999,999,990.00'), i.currency;
  end if;
  if exists (select 1 from public.invoice_taxes where invoice_id = i.id) then
    raise exception 'Esta factura lleva impuestos: cambia sus líneas desde Editar';
  end if;

  select id into v_adj from public.invoice_items
   where invoice_id = i.id and item_type = 'other' and description = 'Ajuste' and service_id is null order by sort_order desc limit 1;
  select count(*), coalesce(sum(line_total), 0) into v_n, v_base
  from public.invoice_items where invoice_id = i.id and id is distinct from v_adj;
  if v_n = 0 then raise exception 'Agrega primero una línea desde Editar'; end if;

  if v_n = 1 and v_adj is null and i.invoice_discount = 0 then
    select * into it from public.invoice_items where invoice_id = i.id;
    v_price := round((p_total + it.line_discount) / it.quantity, d);
    if round(v_price * it.quantity - it.line_discount, d) = p_total then
      update public.invoice_items set unit_price = v_price, line_total = p_total where id = it.id;
      v_base := p_total;
    end if;
  end if;
  v_diff := p_total - v_base;
  if v_diff > 0 then
    if v_adj is not null then
      update public.invoice_items set quantity = 1, unit_price = v_diff, line_discount = 0, line_total = v_diff where id = v_adj;
    else
      insert into public.invoice_items (organization_id, business_id, invoice_id, item_type, description, quantity, unit_price, line_total, sort_order)
      select i.organization_id, i.business_id, i.id, 'other', 'Ajuste', 1, v_diff, v_diff, max(sort_order) + 1
      from public.invoice_items where invoice_id = i.id;
    end if;
  else
    delete from public.invoice_items where id = v_adj;
    v_disc := -v_diff;
  end if;

  update public.invoices set
    subtotal = p_total + v_disc, invoice_discount = v_disc,
    discount_total = v_disc + (select coalesce(sum(line_discount), 0) from public.invoice_items where invoice_id = i.id),
    total = p_total, version = version + 1
  where id = i.id;
end $$;

-- Lleva lo pagado a p_target. Subirlo registra un abono por la diferencia; bajarlo corrige los más recientes.
create function private.edit_paid(i public.invoices, p_target numeric, p_paid numeric, d int, p jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  a public.payment_allocations; pay public.payments;
  v_left numeric := p_paid - p_target; v_take numeric; v_keep numeric; v_reason text;
  v_date date := coalesce(private.date_input(p, 'date', 'La fecha del abono'), private.today(i.organization_id));
begin
  if p_target is null then raise exception 'Escribe un importe'; end if;
  if p_target = p_paid then return; end if;
  if i.status <> 'issued' then raise exception 'Esta factura no admite abonos'; end if;
  if p_target > i.total then
    raise exception 'Supera el total de la factura: quedan % % por cobrar', to_char(i.total - p_paid, 'FM999,999,990.00'), i.currency;
  end if;

  if v_left < 0 then
    perform public.record_payment(jsonb_build_object(
      'business_id', i.business_id, 'client_id', i.client_id, 'currency', i.currency, 'amount', round(-v_left, d)::text,
      'payment_date', v_date, 'method_id', private.txt(p, 'method_id'), 'reference', private.txt(p, 'reference'),
      'idempotency_key', gen_random_uuid(),
      'allocations', jsonb_build_array(jsonb_build_object('invoice_id', i.id, 'amount', round(-v_left, d)::text))));
    return;
  end if;

  v_reason := format('Corrección de lo pagado: de %s a %s %s', round(p_paid, d), round(p_target, d), i.currency);
  for a in select x.* from public.payment_allocations x join public.payments y on y.id = x.payment_id
           where x.invoice_id = i.id and x.status = 'active'
           order by y.payment_date desc nulls last, x.created_at desc, x.id loop
    exit when v_left <= 0;
    v_take := least(a.amount_applied, v_left);
    v_keep := a.amount_applied - v_take;
    v_left := v_left - v_take;
    select * into pay from public.payments where id = a.payment_id for update;
    if v_keep > 0 and a.exchange_rate_id is not null then
      raise exception 'El abono más reciente se pagó en %: corrígelo desde Pagos', pay.currency;
    end if;
    if private.payment_allocated(pay.id) = pay.amount and a.amount_from_payment = pay.amount then
      -- El cobro era solo para esta factura: se anula, y lo que se conserva se registra igual que estaba.
      if exists (select 1 from public.expenses e where e.related_payment_id = pay.id and e.status = 'active') then
        raise exception 'El abono más reciente tiene una comisión registrada: corrígelo desde Pagos';
      end if;
      perform public.void_payment(jsonb_build_object('payment_id', pay.id, 'reason', v_reason, 'idempotency_key', gen_random_uuid()));
      if v_keep > 0 then
        perform public.record_payment(jsonb_build_object(
          'business_id', i.business_id, 'client_id', i.client_id, 'currency', i.currency, 'amount', round(v_keep, d)::text,
          'payment_date', coalesce(pay.payment_date, v_date),
          'method_id', (select m.id from public.payment_methods m where m.id = pay.method_id and m.active),
          'reference', pay.reference, 'notes', pay.notes, 'receipt_path', pay.receipt_path, 'idempotency_key', gen_random_uuid(),
          'allocations', jsonb_build_array(jsonb_build_object('invoice_id', i.id, 'amount', round(v_keep, d)::text))));
      end if;
    else
      -- El cobro también cubre otras facturas o tiene saldo a favor: solo cambia lo aplicado a esta.
      perform public.reverse_allocation(jsonb_build_object('allocation_id', a.id, 'reason', v_reason, 'idempotency_key', gen_random_uuid()));
      if v_keep > 0 then
        perform public.allocate_payment(jsonb_build_object('payment_id', pay.id, 'idempotency_key', gen_random_uuid(),
          'allocations', jsonb_build_array(jsonb_build_object('invoice_id', i.id, 'amount', round(v_keep, d)::text))));
      end if;
    end if;
  end loop;
end $$;

create function private.edit_status(i public.invoices, p_to text, p_paid numeric, d int, p jsonb) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_now text := case when i.status <> 'issued' then i.status when i.total = p_paid then 'paid' else 'pending' end;
begin
  if p_to is null or p_to not in ('draft', 'pending', 'paid', 'void') then raise exception 'Ese estado no es válido'; end if;
  if p_to = v_now then return; end if;

  if v_now = 'draft' then
    if p_to = 'void' then raise exception 'Una factura sin enviar no se anula: elimínala'; end if;
    perform public.issue_invoice(jsonb_build_object('invoice_id', i.id, 'version', i.version, 'idempotency_key', gen_random_uuid()));
    if p_to = 'paid' then
      select * into i from public.invoices where id = i.id;
      perform private.edit_paid(i, i.total, 0, d, p);
    end if;
  elsif v_now = 'void' then
    if p_to <> 'pending' then raise exception 'Una factura anulada vuelve primero a Pendiente'; end if;
    perform private.require_permission(i.business_id, 'invoices.void');
    update public.invoices set status = 'issued', voided_at = null, voided_by = null, void_reason = null where id = i.id;
    -- Los enlaces dejaron de funcionar al anularla y no reviven solos.
    update public.public_invoice_links set revoked_at = now(), revoked_by = auth.uid() where invoice_id = i.id and revoked_at is null;
  elsif p_to = 'void' then
    perform public.void_invoice(jsonb_build_object('invoice_id', i.id, 'reason', private.txt(p, 'reason'), 'idempotency_key', gen_random_uuid()));
  elsif p_to = 'draft' then
    perform private.require_permission(i.business_id, 'invoices.void');
    if p_paid > 0 then
      raise exception 'Tiene % % pagados: pon primero lo pagado en 0', to_char(p_paid, 'FM999,999,990.00'), i.currency;
    end if;
    -- Lo que se envió queda guardado aunque la factura viniera de una importación sin documento.
    if not exists (select 1 from public.invoice_snapshots where invoice_id = i.id) then perform private.snapshot_invoice(i.id); end if;
    update public.invoices set status = 'draft', issued_at = null, issued_by = null, current_snapshot_id = null, version = version + 1
    where id = i.id;
  else
    perform private.edit_paid(i, case p_to when 'paid' then i.total else 0 end, p_paid, d, p);
  end if;
end $$;

-- p: invoice_id, field (status|number|total|paid|balance|payment), value, seen {status, number, total, paid}, idempotency_key
--    y, según el campo, date, method_id, reference o reason. `payment` suma un abono; paid y balance fijan la cifra.
create function public.edit_invoice(p jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  i       public.invoices;
  b       public.businesses;
  d       int;
  v_key   uuid := private.txt(p, 'idempotency_key')::uuid;
  v_field text := private.txt(p, 'field');
  v_seen  jsonb := p->'seen';
  v_prev  jsonb;
  v_paid  numeric;
  v_value numeric;
begin
  perform private.require_session();
  select * into i from public.invoices where id = private.txt(p, 'invoice_id')::uuid for update;
  if i.id is null or i.import_reverted_at is not null
     or not (private.has_permission(i.business_id, 'invoices.read') and private.has_permission(i.business_id, 'invoices.read_amounts')) then
    raise exception 'Esa factura no existe o no tienes acceso' using errcode = '42501';
  end if;
  if v_key is null then raise exception 'Recarga la página e inténtalo de nuevo'; end if;
  v_prev := private.idem_begin(v_key, 'edit_invoice', p);
  if v_prev is not null then return v_prev; end if;

  select * into b from public.businesses where id = i.business_id;
  if not b.active then raise exception 'El negocio está inactivo: sus facturas no se cambian'; end if;
  select decimal_places into d from public.currencies where code = i.currency;
  v_paid := private.invoice_applied(i.id);
  if private.txt(v_seen, 'status') is distinct from i.status
     or private.txt(v_seen, 'number') is distinct from i.invoice_number
     or private.txt(v_seen, 'total') is distinct from round(i.total, d)::text
     or private.txt(v_seen, 'paid') is distinct from round(v_paid, d)::text then
    raise exception 'Esta factura cambió mientras la mirabas. Recarga la página y vuelve a intentarlo';
  end if;

  if v_field in ('number', 'total') then
    -- Corregir una emitida pide el mismo permiso que anularla.
    perform private.require_permission(i.business_id, case when i.status <> 'draft' then 'invoices.void'
                                                           when v_field = 'number' then 'invoices.issue' else 'invoices.write_draft' end);
  end if;
  perform set_config('app.invoice_correction', i.id::text, true);
  perform set_config('app.audit_reason', 'Corrección directa', true);

  if v_field = 'status' then
    perform private.edit_status(i, private.txt(p, 'value'), v_paid, d, p);
  elsif v_field in ('number', 'total') then
    if v_field = 'number' then perform private.edit_number(i, b, private.txt(p, 'value'));
    else perform private.edit_total(i, private.decimal_input(p, 'value', d, 'El total'), v_paid, d); end if;
    if i.status = 'issued' and exists (select 1 from public.invoices where id = i.id and version <> i.version) then
      perform private.snapshot_invoice(i.id);
    end if;
  elsif v_field in ('paid', 'balance', 'payment') then
    v_value := private.decimal_input(p, 'value', d, 'El importe');
    if v_value is null then raise exception 'Escribe un importe'; end if;
    if v_field = 'balance' then
      if v_value > i.total then raise exception 'Por cobrar no puede superar el total: cambia primero el total'; end if;
      v_value := i.total - v_value;
    elsif v_field = 'payment' then
      if v_value = 0 then raise exception 'El abono tiene que ser mayor que cero'; end if;
      v_value := v_paid + v_value;
    end if;
    if i.status = 'draft' and v_value > 0 then
      -- Solo se cobra lo enviado: el primer abono emite la factura.
      if v_value > i.total then raise exception 'Supera el total de la factura'; end if;
      perform private.edit_status(i, 'pending', 0, d, p);
      select * into i from public.invoices where id = i.id;
    end if;
    perform private.edit_paid(i, v_value, v_paid, d, p);
  else
    raise exception 'Ese dato no se cambia desde aquí';
  end if;

  perform set_config('app.invoice_correction', '', true);
  perform set_config('app.audit_reason', '', true);

  select * into i from public.invoices where id = i.id;
  v_paid := private.invoice_applied(i.id);
  v_value := case i.status when 'issued' then i.total - v_paid when 'draft' then i.total else 0 end;
  return private.idem_end(v_key, jsonb_build_object(
    'id', i.id, 'status', i.status, 'number', i.invoice_number, 'issue_date', i.issue_date, 'due_date', i.due_date,
    'total', round(i.total, d)::text, 'paid', round(v_paid, d)::text, 'balance', round(v_value, d)::text,
    'overdue', coalesce(i.status = 'issued' and v_value > 0 and i.due_date < private.today(i.organization_id), false)));
end $$;

-- ───────────────────────── permisos de ejecución

revoke execute on function
  private.correcting(uuid), private.snapshot_invoice(uuid), private.free_number(uuid, int), private.lock_sequence(public.businesses),
  private.edit_number(public.invoices, public.businesses, text), private.edit_total(public.invoices, numeric, numeric, int),
  private.edit_paid(public.invoices, numeric, numeric, int, jsonb), private.edit_status(public.invoices, text, numeric, int, jsonb),
  public.edit_invoice(jsonb)
from public, anon, authenticated;
grant execute on function public.edit_invoice(jsonb) to authenticated;
