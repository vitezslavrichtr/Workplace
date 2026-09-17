import coreWebVitals from 'eslint-config-next/core-web-vitals'
import typescript from 'eslint-config-next/typescript'

/**
 * Next 16 ships flat configs directly — no FlatCompat shim.
 */
const config = [
  ...coreWebVitals,
  ...typescript,
  {
    ignores: ['.next/**', 'node_modules/**', 'out/**', 'next-env.d.ts'],
  },
  {
    files: ['scripts/**/*.mjs'],
    rules: {
      // The generator and the audit are Node scripts; console output is the point.
      'no-console': 'off',
    },
  },
]

export default config
