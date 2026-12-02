import { defineConfig } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypeScript from 'eslint-config-next/typescript'

export default defineConfig([...nextVitals, ...nextTypeScript, {
  files: ['app/page.tsx', 'app/lomba/**/page.tsx', 'app/akun/page.tsx'],
  // Portal navigation uses native document requests to check the session again.
  rules: { '@next/next/no-html-link-for-pages': 'off' },
}])
