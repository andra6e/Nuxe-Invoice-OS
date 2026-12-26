import { describe, expect, it } from 'vitest'
import {
  businessSchema,
  clientListParamsSchema,
  clientSchema,
  clientUpdateSchema,
  endClientSchema,
  serviceSchema,
  exchangeRateSchema,
  inviteSchema,
  loginSchema,
  newPasswordSchema,
  organizationSchema,
  profileSchema,
  safeNext,
} from '@/lib/schemas'

const BID = '3f1c1a3e-8a51-4a6b-9a55-2a8a1b0f1c2d'
const client = {
  name: '  Acme Studio ',
  client_type: 'company',
  email: ' Hola@Acme.TEST ',
  phone: '',
  country: 'hn',
  address: '',
  tax_id: '',
  notes: '',
  business_ids: [BID],
}
const service = {
  name: 'Reel',
  category: 'short_video',
  unit: 'video',
  default_price: '150.00',
  currency: 'USD',
  description: '',
  active: true,
  is_default: false,
}

const business = {
  name: 'Nuxe Productions',
  slug: '',
  invoice_prefix: 'inv',
  base_currency: 'USD',
  default_due_days: '15',
  accent: '#2BD2C1',
  legal_name: '',
  tax_id: '',
  address: '',
  email: '',
  phone: '',
  default_terms: '',
}

describe('safeNext (sin redirecciones abiertas)', () => {
  it('acepta rutas internas', () => {
    expect(safeNext('/settings/members')).toBe('/settings/members')
  })
  it('rechaza dominios externos y rutas raras', () => {
    expect(safeNext('https://evil.test')).toBe('/overview')
    expect(safeNext('//evil.test')).toBe('/overview')
    expect(safeNext('/\\evil.test')).toBe('/overview')
    expect(safeNext(undefined)).toBe('/overview')
  })
  it('rechaza lo que el navegador convertiría en otro sitio', () => {
    for (const evil of [
      '/\t/evil.test',
      '/\n/evil.test',
      '/\r/evil.test',
      '/x\\..\\evil',
      '/.//evil.test',
      '/a/..//evil.test',
      ' //evil.test',
      '/ /evil.test',
    ]) {
      expect(safeNext(evil), JSON.stringify(evil)).toBe('/overview')
    }
  })
  it('conserva los filtros de la ruta', () => {
    expect(safeNext('/invoices?estado=draft&q=caf%C3%A9')).toBe('/invoices?estado=draft&q=caf%C3%A9')
  })
})

describe('businessSchema', () => {
  it('normaliza prefijo, días y vacíos a null', () => {
    const r = businessSchema.parse(business)
    expect(r.invoice_prefix).toBe('INV')
    expect(r.default_due_days).toBe(15)
    expect(r.slug).toBeNull()
    expect(r.email).toBeNull()
    expect(r.legal_name).toBeNull()
  })
  it('rechaza prefijos con números o demasiado largos', () => {
    expect(businessSchema.safeParse({ ...business, invoice_prefix: 'IN1' }).success).toBe(false)
    expect(businessSchema.safeParse({ ...business, invoice_prefix: 'ABCDEFG' }).success).toBe(false)
  })
  it('rechaza plazo fuera de 0–365 y correo inválido', () => {
    expect(businessSchema.safeParse({ ...business, default_due_days: '400' }).success).toBe(false)
    expect(businessSchema.safeParse({ ...business, email: 'no-es-correo' }).success).toBe(false)
  })
})

describe('exchangeRateSchema', () => {
  const rate = { base: 'USD', quote: 'HNL', rate: '26.25', effective_date: '2026-12-25', note: '', overrides_id: '' }
  it('acepta una tasa válida y deja nulos los opcionales', () => {
    const r = exchangeRateSchema.parse(rate)
    expect(r.overrides_id).toBeNull()
    expect(r.note).toBeNull()
  })
  it('rechaza misma moneda, cero, coma decimal y texto', () => {
    expect(exchangeRateSchema.safeParse({ ...rate, quote: 'USD' }).success).toBe(false)
    expect(exchangeRateSchema.safeParse({ ...rate, rate: '0' }).success).toBe(false)
    expect(exchangeRateSchema.safeParse({ ...rate, rate: '26,25' }).success).toBe(false)
    expect(exchangeRateSchema.safeParse({ ...rate, rate: 'abc' }).success).toBe(false)
  })
})

describe('inviteSchema', () => {
  it('exige al menos un negocio y un rol permitido', () => {
    const base = {
      email: 'Ana@X.com ',
      role: 'finance_manager',
      business_ids: ['3f1c1a3e-8a51-4a6b-9a55-2a8a1b0f1c2d'],
      expires_in_hours: '72',
    }
    expect(inviteSchema.parse(base).email).toBe('ana@x.com')
    expect(inviteSchema.safeParse({ ...base, business_ids: [] }).success).toBe(false)
    expect(inviteSchema.safeParse({ ...base, role: 'owner' }).success).toBe(false)
  })
})

describe('contraseñas y acceso', () => {
  it('mínimo 10 caracteres y confirmación igual', () => {
    expect(newPasswordSchema.safeParse({ password: 'corta', confirm: 'corta' }).success).toBe(false)
    expect(newPasswordSchema.safeParse({ password: 'una frase larga', confirm: 'otra frase larga' }).success).toBe(
      false,
    )
    expect(newPasswordSchema.safeParse({ password: 'una frase larga', confirm: 'una frase larga' }).success).toBe(true)
  })
  it('login normaliza el correo', () => {
    expect(loginSchema.parse({ email: ' DIEGO@X.COM', password: 'x' }).email).toBe('diego@x.com')
  })
})

describe('regresión: el servidor acepta la salida del resolver', () => {
  // react-hook-form envía los valores ya transformados (vacíos → null). Volver a validarlos no puede fallar.
  it('cada esquema valida su propia salida', () => {
    const cases: [{ parse: (v: unknown) => unknown }, unknown][] = [
      [businessSchema, business],
      [
        exchangeRateSchema,
        { base: 'USD', quote: 'HNL', rate: '26.25', effective_date: '2026-12-25', note: '', overrides_id: '' },
      ],
      [profileSchema, { full_name: '', theme: 'dark' }],
      [
        organizationSchema,
        {
          name: 'Org',
          reporting_currency: 'USD',
          timezone: 'America/Tegucigalpa',
          revenue_recognition: 'service_period',
        },
      ],
      [
        inviteSchema,
        {
          email: 'a@b.co',
          role: 'team_member',
          business_ids: ['3f1c1a3e-8a51-4a6b-9a55-2a8a1b0f1c2d'],
          expires_in_hours: '24',
        },
      ],
      [clientSchema, client],
      [clientUpdateSchema, { ...client, status: 'archived' }],
      [endClientSchema, { ...client, business_ids: undefined, client_type: 'person' }],
      [serviceSchema, service],
      [serviceSchema, { ...service, default_price: '' }],
    ]
    for (const [schema, input] of cases) {
      const once = schema.parse(input)
      expect(schema.parse(once)).toEqual(once)
    }
  })
})

describe('clientes y servicios', () => {
  it('normaliza la ficha del cliente', () => {
    const c = clientSchema.parse(client)
    expect(c).toMatchObject({ name: 'Acme Studio', email: 'hola@acme.test', country: 'HN', phone: null, notes: null })
  })

  it('exige un negocio y valida correo y país', () => {
    expect(clientSchema.safeParse({ ...client, business_ids: [] }).success).toBe(false)
    expect(clientSchema.safeParse({ ...client, email: 'no-es-correo' }).success).toBe(false)
    expect(clientSchema.safeParse({ ...client, country: 'HON' }).success).toBe(false)
    expect(clientSchema.safeParse({ ...client, client_type: 'otro' }).success).toBe(false)
  })

  it('un cliente final nunca es agencia', () => {
    expect(endClientSchema.safeParse({ ...client, client_type: 'agency' }).success).toBe(false)
  })

  it('el precio sugerido es opcional y va con punto decimal', () => {
    expect(serviceSchema.parse({ ...service, default_price: '' }).default_price).toBeNull()
    expect(serviceSchema.safeParse({ ...service, default_price: '150,00' }).success).toBe(false)
    expect(serviceSchema.safeParse({ ...service, default_price: '-1' }).success).toBe(false)
    expect(serviceSchema.safeParse({ ...service, unit: 'kg' }).success).toBe(false)
  })

  it('los parámetros raros de la URL vuelven al valor predeterminado', () => {
    expect(
      clientListParamsSchema.parse({ pagina: '-3', por: '7', estado: 'x', orden: 'y', tipo: 'z', agencia: '1' }),
    ).toEqual({
      q: '',
      tipo: undefined,
      estado: 'active',
      orden: 'name',
      pagina: 1,
      por: 25,
      agencia: undefined,
    })
    expect(clientListParamsSchema.parse({ q: ' acme ', pagina: '3', por: '50', tipo: 'agency' })).toMatchObject({
      q: 'acme',
      pagina: 3,
      por: 50,
      tipo: 'agency',
    })
  })
})
