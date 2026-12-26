-- Exporta la v1 a los archivos que lee Ajustes › Importar. SOLO LEE: son cinco «select».
-- Uso: en el editor SQL del proyecto de la v1, ejecuta cada consulta por separado y descarga el resultado como CSV
-- con el nombre indicado. Guárdalos en imports/ (carpeta ignorada por Git: son datos reales).

-- ─── clientes.csv
-- El tipo sale vacío (se toma «empresa»): la v1 no distinguía agencias. Escribe «agencia» en las que lo sean.
select coalesce(c.legacy_id, c.id::text) as "ID", c.name as "Nombre", '' as "Tipo", c.email as "Correo", c.phone as "Teléfono",
       c.address as "Dirección", c.notes as "Notas", case when c.active then 'activo' else 'archivado' end as "Estado"
from public.clients c order by c.name;

-- ─── facturas.csv
-- Las que la v1 no pudo asociar a un cliente salen con el cliente vacío: hay que escribirlo, o esa factura no entra.
select i.number as "ID", i.number as "Número", i.legacy_name as "Nombre en el origen", c.name as "Cliente",
       case i.status when 'draft' then 'borrador' when 'sent' then 'emitida' else 'anulada' end as "Estado",
       i.issue_date as "Fecha de emisión", i.due_date as "Vencimiento", to_char(i.period, 'YYYY-MM') as "Mes de servicio", 'USD' as "Moneda",
       t.total as "Total", case when i.status = 'sent' then t.total - t.paid end as "Saldo",
       i.contract_number as "Contrato", i.terms as "Términos", i.internal_notes as "Notas internas"
from public.invoices i
left join public.clients c on c.id = i.client_id
cross join lateral (select
  round((select coalesce(sum(x.amount), 0) from public.invoice_items x where x.invoice_id = i.id) * (1 + i.tax_rate / 100), 2) as total,
  (select coalesce(sum(p.amount), 0) from public.payments p where p.invoice_id = i.id) as paid) t
order by i.number;

-- ─── lineas.csv
select i.number as "Factura", x.title as "Descripción", x.qty as "Cantidad", x.unit_price as "Precio", x.description as "Notas"
from public.invoice_items x join public.invoices i on i.id = x.invoice_id order by i.number, x.position;

-- ─── cobros.csv
-- Un cobro sin fecha en la v1 sale sin fecha: no se inventa.
select p.id as "ID", i.number as "Factura", p.amount as "Importe", 'USD' as "Moneda", p.paid_on as "Fecha", p.method as "Método", p.note as "Notas"
from public.payments p join public.invoices i on i.id = p.invoice_id order by i.number, p.paid_on, p.created_at, p.id;

-- ─── gastos.csv
-- Solo gastos de empresa ya ocurridos. Quedan fuera los personales (P2), las transferencias y los ingresos: los ingresos
-- son el mismo dinero que los cobros de las facturas y contarían dos veces.
select t.id as "ID", coalesce(nullif(btrim(t.notes), ''), nullif(btrim(t.subcategory), ''), t.category, 'Gasto') as "Descripción",
       case t.rubro when 'colaboradores' then 'Colaboradores y freelancers' when 'software' then 'Software y suscripciones'
                    when 'equipo' then 'Equipo' when 'marketing' then 'Publicidad y marketing' when 'impuestos' then 'Impuestos y trámites'
                    when 'comisiones' then 'Comisiones de cobro' else 'Otros' end as "Categoría",
       t.amount as "Importe", t.currency as "Moneda", t.date as "Fecha", t.date as "Fecha de pago",
       concat_ws(' · ', 'Rubro en la v1: ' || t.rubro, 'Cuenta: ' || t.account) as "Notas"
from public.transactions t
where t.type = 'gasto' and t.scope = 'empresa' and not t.planned
order by t.date, t.created_at, t.id;
