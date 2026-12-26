import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// .env.example se sube al repositorio: nunca debe llevar valores secretos.
describe('.env.example', () => {
  const text = readFileSync('.env.example', 'utf8')
  it('no contiene claves secretas de Supabase', () => {
    expect(text).not.toMatch(/sb_secret_/)
    expect(text).not.toMatch(/eyJ[A-Za-z0-9_-]{20,}/)
  })
  it('la variable secreta está vacía', () => {
    expect(text).toMatch(/^SUPABASE_SECRET_KEY=\s*$/m)
    expect(text).toMatch(/^CRON_SECRET=\s*$/m)
  })
})
