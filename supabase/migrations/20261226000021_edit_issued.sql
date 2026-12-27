-- Editar una factura emitida con el mismo formulario: agregar, cambiar o quitar líneas (D-104).
--   - Conserva número, cliente, moneda y cobros; el total nunca queda por debajo de lo ya pagado.
--   - Pide el mismo permiso que anularla y guarda una versión nueva del documento; las anteriores se conservan.

-- Cambia un texto que tiene que aparecer una sola vez en la función; si no, la migración se detiene.
create function private.patch_once(p_def text, p_old text, p_new text) returns text
language plpgsql immutable set search_path = ''
as $$
begin
  if (length(p_def) - length(replace(p_def, p_old, ''))) / length(p_old) <> 1 then
    raise exception 'La función no es la esperada: %', left(p_old, 60);
  end if;
  return replace(p_def, p_old, p_new);
end $$;

-- ───────────────────────── la protección admite los datos del formulario, nunca otro cliente ni otra moneda

do $$
begin
  execute private.patch_once(pg_get_functiondef('private.guard_invoice()'::regprocedure),
    $a$'voided_at', 'voided_by', 'void_reason', 'updated_at'];$a$,
    $b$'voided_at', 'voided_by', 'void_reason', 'updated_at',
                        'issue_date', 'due_date', 'service_period_start', 'service_period_end', 'tax_total',
                        'contract_number', 'notes', 'terms', 'internal_notes'];$b$);
end $$;

-- ───────────────────────── guardar

do $$
declare v text := pg_get_functiondef('public.save_invoice_draft(jsonb)'::regprocedure);
begin
  v := private.patch_once(v, $a$if i.status <> 'draft' then$a$, $b$if i.status = 'void' then$b$);
  v := private.patch_once(v, $a$'Solo se editan borradores. Una factura emitida no cambia: se anula'$a$,
                             $b$'Una factura anulada no se edita: ponla primero en Pendiente'$b$);
  v := private.patch_once(v, $a$    select * into b from public.businesses where id = i.business_id;$a$,
$b$    select * into b from public.businesses where id = i.business_id;
    if i.status = 'issued' then
      perform private.require_permission(i.business_id, 'invoices.void');
      if not b.active then raise exception 'El negocio está inactivo: sus facturas no se cambian'; end if;
      perform set_config('app.invoice_correction', i.id::text, true);
      perform set_config('app.audit_reason', 'Edición de una factura emitida', true);
      -- Una importada sin documento guarda primero cómo estaba.
      if not exists (select 1 from public.invoice_snapshots where invoice_id = i.id) then perform private.snapshot_invoice(i.id); end if;
    end if;$b$);
  v := private.patch_once(v, $a$  i.client_id := v_client.id;$a$,
$b$  if i.status = 'issued' and v_client.id <> i.client_id then
    raise exception 'Para cambiar el cliente, vuelve a ponerla «Sin enviar»';
  end if;
  i.client_id := v_client.id;$b$);
  v := private.patch_once(v, $a$  i.currency := upper(coalesce(private.txt(p, 'currency'), b.base_currency));$a$,
$b$  if i.status = 'issued' and upper(coalesce(private.txt(p, 'currency'), i.currency)) <> i.currency then
    raise exception 'Para cambiar la moneda, vuelve a ponerla «Sin enviar»';
  end if;
  i.currency := upper(coalesce(private.txt(p, 'currency'), case when i.status = 'issued' then i.currency end, b.base_currency));$b$);
  v := private.patch_once(v, $a$  if i.due_date < i.issue_date then raise exception 'El vencimiento no puede ser anterior a la emisión'; end if;$a$,
$b$  if i.status = 'issued' and (i.issue_date is null or i.due_date is null) then
    raise exception 'Una factura emitida lleva fecha de emisión y de vencimiento';
  end if;
  if i.due_date < i.issue_date then raise exception 'El vencimiento no puede ser anterior a la emisión'; end if;$b$);
  v := private.patch_once(v, $a$    v_taxes := v_taxes || jsonb_build_object($a$,
$b$    -- Un impuesto que ya llevaba la factura emitida conserva su nombre y su tasa.
    if i.status = 'issued' and v_rate.id = any (v_old_rates) then
      select t.name_snapshot, t.rate_snapshot into v_rate.name, v_rate.rate
      from public.invoice_taxes t where t.invoice_id = i.id and t.tax_rate_id = v_rate.id;
    end if;
    v_taxes := v_taxes || jsonb_build_object($b$);
  v := private.patch_once(v, $a$  i.total := v_taxable + v_tax;$a$,
$b$  i.total := v_taxable + v_tax;
  if i.status = 'issued' then
    if jsonb_array_length(v_lines) = 0 then raise exception 'Una factura emitida lleva al menos una línea'; end if;
    if i.total <= 0 then raise exception 'El total tiene que ser mayor que cero'; end if;
    if i.total < private.invoice_applied(i.id) then
      raise exception 'Ya tiene % % pagados: el total no puede ser menor',
        to_char(private.invoice_applied(i.id), 'FM999,999,990.00'), i.currency;
    end if;
  end if;$b$);
  v := private.patch_once(v, $a$  return private.idem_end(case when v_new then v_key end,$a$,
$b$  if i.status = 'issued' then
    perform private.snapshot_invoice(i.id);
    perform set_config('app.invoice_correction', '', true);
    perform set_config('app.audit_reason', '', true);
  end if;

  return private.idem_end(case when v_new then v_key end,$b$);
  execute v;
end $$;

-- ───────────────────────── leer: quién puede editarla y qué versiones tuvo

do $$
declare v text := pg_get_functiondef('public.get_invoice(uuid)'::regprocedure);
begin
  v := private.patch_once(v, $a$      'edit', i.status = 'draft' and private.has_permission(i.business_id, 'invoices.write_draft'),$a$,
$b$      'edit', private.has_permission(i.business_id, 'invoices.write_draft') and (i.status = 'draft'
        or (i.status = 'issued' and private.has_permission(i.business_id, 'invoices.void')
            and exists (select 1 from public.businesses b where b.id = i.business_id and b.active))),$b$);
  v := private.patch_once(v, $a$    'can', jsonb_build_object($a$,
$b$    -- Cambios hechos después de emitirla, del más reciente al más antiguo. La versión de cada emisión no es un cambio.
    'revisions', (
      select coalesce(jsonb_agg(jsonb_build_object('at', r.created_at, 'before', r.before, 'total', r.total) order by r.version desc), '[]'::jsonb)
      from (select s.version, s.created_at, s.payload->>'total' as total,
                   lag(s.payload->>'total') over (order by s.version) as before
            from public.invoice_snapshots s where s.invoice_id = i.id) r
      where r.version > 1 and r.created_at is distinct from i.issued_at),
    'can', jsonb_build_object($b$);
  execute v;
end $$;

drop function private.patch_once(text, text, text);
