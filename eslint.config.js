import js from '@eslint/js'
import react from 'eslint-plugin-react'
import globals from 'globals'
export default [
  { ignores: ['**/dist/**', '**/coverage/**'] },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx,mjs}'],
    plugins: { react },
    languageOptions: {
      globals: { ...globals.node, ...globals.browser, db: 'readonly' },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'react/jsx-uses-vars': 'error',
      'no-unused-vars': ['error', { args: 'after-used', argsIgnorePattern: '^next$' }],
    },
  },
]
