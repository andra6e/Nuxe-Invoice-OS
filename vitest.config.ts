import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      // 'server-only' lanza fuera de un bundle de servidor; en pruebas unitarias es inocuo.
      'server-only': path('./tests/stubs/server-only.ts'),
      '@': path('./src'),
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    testTimeout: 60_000,
    hookTimeout: 120_000,
    pool: 'forks',
  },
})
