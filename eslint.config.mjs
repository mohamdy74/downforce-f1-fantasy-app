// ESLint flat config (QA-02): the repo's second gate next to tsc.
// Recommended JS + TypeScript rules only — no React plugin (the app
// has no JSX lint needs beyond what tsc already catches) and no
// formatting rules (no prettier config in this repo). `dist/` and the
// generated Capacitor Android shell are not linted.
import js from '@eslint/js'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: ['dist', 'android', 'node_modules'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
)
