// X01, X02, X03 y permisos de tabla: la superficie expuesta a la API es la mínima.
import { beforeAll, describe, expect, it } from 'vitest'
import { ANON, createTestDb, createUser, rpc, select, seedOrganization, user, type TestDb } from './harness'

let db: TestDb
let ctx: Awaited<ReturnType<typeof seedOrganization>>

beforeAll(async () => {
  db = await createTestDb()
  ctx = await seedOrganization(db)
})

describe('superficie de la base', () => {
  it('X01: todas las tablas de public tienen RLS', async () => {
    const r = await db.query(
      "select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity",
    )
    expect(r.rows).toEqual([])
  })

  it('X02: anon no puede ejecutar ninguna función de public ni de private', async () => {
    const r =
      await db.query(`select n.nspname || '.' || p.proname as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname in ('public', 'private') and has_function_privilege('anon', p.oid, 'execute')`)
    expect(r.rows).toEqual([])
  })

  it('anon no tiene ningún permiso sobre tablas', async () => {
    const r =
      await db.query(`select relname from pg_class c where relnamespace in ('public'::regnamespace, 'private'::regnamespace) and relkind in ('r', 'v')
      and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('anon', c.oid, 'insert')
        or has_table_privilege('anon', c.oid, 'update') or has_table_privilege('anon', c.oid, 'delete'))`)
    expect(r.rows).toEqual([])
  })

  it('authenticated no puede escribir directamente en ninguna tabla (D-003)', async () => {
    const r =
      await db.query(`select relname from pg_class c where relnamespace in ('public'::regnamespace, 'private'::regnamespace) and relkind = 'r'
      and (has_table_privilege('authenticated', c.oid, 'insert') or has_table_privilege('authenticated', c.oid, 'update')
        or has_table_privilege('authenticated', c.oid, 'delete') or has_table_privilege('authenticated', c.oid, 'truncate'))`)
    expect(r.rows).toEqual([])
  })

  it('authenticated no lee invitaciones ni tablas privadas', async () => {
    const r =
      await db.query(`select relname from pg_class c where relkind = 'r' and has_table_privilege('authenticated', c.oid, 'select')
      and (relname = 'invitations' or relnamespace = 'private'::regnamespace)`)
    expect(r.rows).toEqual([])
  })

  it('las funciones que ejecuta authenticated son exactamente las previstas', async () => {
    const r = await db.query<{
      f: string
    }>(`select n.nspname || '.' || p.proname as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname in ('public', 'private') and has_function_privilege('authenticated', p.oid, 'execute') order by 1`)
    expect(r.rows.map((x) => x.f)).toEqual([
      'private.business_ids',
      'private.client_ids',
      'private.has_org_permission',
      'private.has_permission',
      'private.org_ids',
      'private.org_ids_with',
      'private.owner_org_ids',
      'private.receipt_allowed',
      'public.accept_invitation',
      'public.allocate_payment',
      'public.confirm_expense',
      'public.create_invitation',
      'public.create_public_link',
      'public.delete_invoice_draft',
      'public.edit_invoice',
      'public.generate_recurring_expenses',
      'public.get_analytics',
      'public.get_client',
      'public.get_client_billing',
      'public.get_debtors',
      'public.get_expense',
      'public.get_expense_options',
      'public.get_export',
      'public.get_fx_report',
      'public.get_generated',
      'public.get_import',
      'public.get_invoice',
      'public.get_invoice_balance',
      'public.get_invoice_options',
      'public.get_payment',
      'public.get_payment_options',
      'public.get_report_rows',
      'public.get_trend',
      'public.invite_client_user',
      'public.issue_invoice',
      'public.list_audit_logs',
      'public.list_client_access',
      'public.list_clients',
      'public.list_deliverables',
      'public.list_expenses',
      'public.list_imports',
      'public.list_invoice_activity',
      'public.list_invoices',
      'public.list_members',
      'public.list_movements',
      'public.list_open_invoices',
      'public.list_payments',
      'public.list_recurring_expenses',
      'public.list_services',
      'public.list_years',
      'public.log_invoice_activity',
      'public.me',
      'public.portal_invoice',
      'public.portal_list_invoices',
      'public.portal_list_payments',
      'public.preview_rate_impact',
      'public.record_expense',
      'public.record_expense_disbursement',
      'public.record_payment',
      'public.reverse_allocation',
      'public.revert_import',
      'public.revoke_invitation',
      'public.revoke_public_link',
      'public.run_import',
      'public.save_business',
      'public.save_client',
      'public.save_client_billing',
      'public.save_expense_category',
      'public.save_invoice_draft',
      'public.save_invoice_messages',
      'public.save_payment_method',
      'public.save_recurring_expense',
      'public.save_service',
      'public.save_tax_rate',
      'public.save_vendor',
      'public.set_agency_link',
      'public.set_client_access',
      'public.set_exchange_rate',
      'public.set_invoice_sequence',
      'public.start_invoice_email',
      'public.update_expense',
      'public.update_member_access',
      'public.update_organization',
      'public.update_profile',
      'public.void_disbursement',
      'public.void_expense',
      'public.void_invoice',
      'public.void_payment',
    ])
  })
  it('las funciones SECURITY DEFINER fijan search_path', async () => {
    const r = await db.query(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname in ('public', 'private') and p.prosecdef and not exists (
        select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')`)
    expect(r.rows).toEqual([])
  })

  it('nadie con sesión puede hacerse Owner con bootstrap_owner', async () => {
    await expect(select(db, ctx.owner, `select private.bootstrap_owner('owner@demo.test', 'x')`)).rejects.toThrow(
      /permission denied/,
    )
  })

  it('anon no puede llamar a la API', async () => {
    await expect(rpc(db, ANON, 'me')).rejects.toThrow(/permission denied/)
  })
})

describe('X03: una cuenta sin membresía no ve nada', () => {
  let stranger: ReturnType<typeof user>
  beforeAll(async () => {
    stranger = user(await createUser(db, 'nadie@demo.test'))
  })

  it('no ve organizaciones, negocios, membresías, tasas ni auditoría', async () => {
    for (const t of [
      'organizations',
      'businesses',
      'memberships',
      'business_members',
      'exchange_rates',
      'audit_logs',
      'agency_clients',
      'tax_rates',
      'invoices',
      'invoice_items',
      'invoice_taxes',
      'invoice_sequences',
      'invoice_snapshots',
      'document_versions',
      'payment_methods',
      'payments',
      'payment_allocations',
      'expense_categories',
      'vendors',
      'recurring_expenses',
      'expenses',
      'expense_disbursements',
      'client_users',
    ]) {
      expect(await select(db, stranger, `select * from public.${t}`), t).toEqual([])
    }
    for (const t of ['clients', 'services']) {
      expect(await select(db, stranger, `select id from public.${t}`), t).toEqual([])
    }
    expect(await select(db, stranger, 'select client_id from public.business_clients')).toEqual([])
  })

  it('me() devuelve listas vacías', async () => {
    const me = await rpc(db, stranger, 'me')
    expect(me.organizations).toEqual([])
    expect(me.businesses).toEqual([])
  })

  it('no puede crear negocios ni invitar ni listar miembros', async () => {
    await expect(
      rpc(db, stranger, 'save_business', { p: { organization_id: ctx.orgId, name: 'X', invoice_prefix: 'XX' } }),
    ).rejects.toThrow(/No tienes permiso/)
    await expect(
      rpc(db, stranger, 'create_invitation', {
        p: { organization_id: ctx.orgId, email: 'a@b.co', role: 'team_member', business_ids: [ctx.businessA] },
      }),
    ).rejects.toThrow(/No tienes permiso/)
    await expect(rpc(db, stranger, 'list_members', { p_org: ctx.orgId })).rejects.toThrow(/No tienes permiso/)
    await expect(
      rpc(db, stranger, 'set_exchange_rate', {
        p: { organization_id: ctx.orgId, base: 'USD', quote: 'HNL', rate: 26, effective_date: '2026-12-01' },
      }),
    ).rejects.toThrow(/No tienes permiso/)
  })

  it('no puede escribir directamente en las tablas', async () => {
    await expect(
      select(
        db,
        stranger,
        `insert into public.memberships (organization_id, user_id, role_key) values ($1, auth.uid(), 'owner')`,
        [ctx.orgId],
      ),
    ).rejects.toThrow(/permission denied/)
    await expect(
      select(
        db,
        stranger,
        `insert into public.audit_logs (organization_id, action, entity_type) values ($1, 'insert', 'x')`,
        [ctx.orgId],
      ),
    ).rejects.toThrow(/permission denied/)
  })
})
