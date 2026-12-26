import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // El cliente con la clave secreta solo puede importarse desde código de servidor.
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: '@supabase/supabase-js', importNames: ['createClient'], message: 'Usa src/lib/supabase/*' }],
        },
      ],
    },
  },
  { files: ['src/lib/supabase/admin.ts', 'tests/**', 'scripts/**'], rules: { 'no-restricted-imports': 'off' } },
  // Las respuestas JSON de las RPC en pruebas se inspeccionan sin tipar.
  { files: ['tests/**'], rules: { '@typescript-eslint/no-explicit-any': 'off' } },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'coverage/**',
    'docs/**',
    '.claude/**',
    'graphify-out/**',
    'mobile/**',
  ]),
])
