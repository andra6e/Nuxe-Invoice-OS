// Mide las consultas de la aplicación con volumen sintético sobre las migraciones reales (PGlite, en memoria:
// no toca ninguna base). `npm run db:bench`
import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'

const INVOICES = Number(process.env.INVOICES ?? 5000)
const stub = readFileSync('tests/db/harness.ts', 'utf8').match(/SUPABASE_STUB = `([\s\S]*?)`\n/)[1]
const db = await PGlite.create({ extensions: { pgcrypto } })
await db.exec(stub)
for (const f of readdirSync('supabase/migrations').sort())
  await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8').replaceAll('\r\n', '\n'))

const one = async (sql, args = []) => Object.values((await db.query(sql, args)).rows[0])[0]
const uid = await one(`insert into auth.users (email) values ('dueno@demo.test') returning id`)
const org = (await one(`select private.bootstrap_owner('dueno@demo.test', 'Volumen')`)).organization_id
const as = async (fn, p) => {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid])
  return one(`select public.${fn}($1::jsonb)`, [JSON.stringify(p)])
}
const bus = []
for (const [name, invoice_prefix] of [
  ['Uno', 'UNO'],
  ['Dos', 'DOS'],
])
  bus.push((await as('save_business', { organization_id: org, name, invoice_prefix })).id)

// Datos directos, sin triggers: solo interesa el volumen. Totales coherentes entre sí.
await db.exec('set session_replication_role = replica')
await db.query(
  `insert into public.clients (organization_id, name, client_type)
   select $1, 'Cliente ' || g, 'company' from generate_series(1, 200) g`,
  [org],
)
await db.exec(`
  create temp table b as select id, organization_id, row_number() over () as n from public.businesses;
  create temp table c as select id, row_number() over () as n from public.clients;
  insert into public.business_clients (organization_id, business_id, client_id) select b.organization_id, b.id, c.id from b, c;
  create temp table inv as
    select gen_random_uuid() as id, gen_random_uuid() as pay, g, b.id as business_id, b.organization_id, c.id as client_id,
           date '2026-12-31' - (g * 3650 / ${INVOICES})::int as d, 100 + g % 400 as amount
    from generate_series(1, ${INVOICES}) g join b on b.n = 1 + g % 2 join c on c.n = 1 + g % 200;
  insert into public.invoices (id, organization_id, business_id, client_id, invoice_number, sequence_number, status, currency,
      issue_date, due_date, service_period_start, service_period_end, subtotal, total, issued_at, created_at)
    select id, organization_id, business_id, client_id, 'N-' || g, g, 'issued', 'USD', d, d + 15, d - 30, d, amount, amount, d, d from inv;
  insert into public.invoice_items (organization_id, business_id, invoice_id, description, quantity, unit_price, line_total, sort_order)
    select organization_id, business_id, id, 'Línea ' || s, 1, amount / 5.0, amount / 5.0, s from inv, generate_series(1, 5) s;
  insert into public.payments (id, organization_id, business_id, client_id, amount, currency, payment_date)
    select pay, organization_id, business_id, client_id, amount, 'USD', d + 10 from inv where g % 5 <> 0;
  insert into public.payment_allocations (organization_id, business_id, payment_id, invoice_id, amount_from_payment, amount_applied)
    select organization_id, business_id, pay, id, amount, amount from inv where g % 5 <> 0;
  insert into public.expenses (organization_id, business_id, category_id, cost_type, description, amount, currency, expense_date)
    select i.organization_id, i.business_id, (select id from public.expense_categories k where k.business_id = i.business_id limit 1),
           'general', 'Gasto ' || g || '.' || s, 20, 'USD', d from inv i, generate_series(1, 2) s;
  insert into public.expense_disbursements (organization_id, business_id, expense_id, amount, currency, amount_applied, payment_date)
    select organization_id, business_id, id, amount, currency, amount, expense_date from public.expenses;
  insert into public.audit_logs (organization_id, business_id, action, entity_type, entity_id, new_values, created_at)
    select organization_id, business_id, 'insert', 'invoices', id, '{"invoice_number":"x"}', d from inv, generate_series(1, 10);
`)
await db.exec('set session_replication_role = origin; analyze;')

const ALL = ['metrics', 'series', 'categories', 'businesses', 'clients', 'services', 'open', 'collection', 'recent']
const range = { from: '2026-01-01', to: '2026-12-31' }
const cases = [
  ['list_invoices', { organization_id: org }],
  ['list_invoices', { organization_id: org, status: 'overdue' }],
  ['list_invoices', { organization_id: org, page: 90 }],
  ['list_payments', { organization_id: org }],
  ['list_expenses', { organization_id: org }],
  ['list_clients', { organization_id: org }],
  ['list_audit_logs', { organization_id: org }],
  ['list_audit_logs', { organization_id: org, business_id: bus[0], page: 200 }],
  ...ALL.map((x) => ['get_analytics', { organization_id: org, basis: 'service', ...range, sections: [x] }]),
  ['get_analytics', { organization_id: org, basis: 'cash', ...range, sections: ALL }],
  ['get_analytics', { organization_id: org, basis: 'service', from: '2017-01-01', to: '2026-12-31', sections: ALL }],
]
console.log(
  `${INVOICES} facturas, ${INVOICES * 5} líneas, ${INVOICES * 2} gastos, ${INVOICES * 10} registros de auditoría`,
)
for (const [fn, p] of cases) {
  const times = []
  try {
    for (let i = 0; i < 3; i++) {
      const t = performance.now()
      await as(fn, p)
      times.push(performance.now() - t)
    }
    const { business_id, ...rest } = { ...p, organization_id: undefined }
    if (rest.sections?.length > 1) rest.sections = 'todas'
    console.log(
      `${Math.min(...times)
        .toFixed(0)
        .padStart(6)} ms  ${fn} ${JSON.stringify(rest)}${business_id ? ' (un negocio)' : ''}`,
    )
  } catch (e) {
    console.log(`   ERROR  ${fn}: ${e.message}`)
    process.exitCode = 1
  }
}
