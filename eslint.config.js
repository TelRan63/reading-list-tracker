// Shared ESLint configuration (ESLint 10 flat config). It turns constitution rules into checks:
// no `any` (Principle II), named exports only (VI), no dangerouslySetInnerHTML (V), and routes
// that never import models directly (VI). See research.md R12.
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { importX } from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      'packages/shared/src/api-types.ts',
      '.specify/**',
      '.claude/**',
      'specs/**',
    ],
  },

  js.configs.recommended,
  tseslint.configs.strict,

  // All code: TypeScript rules and named exports only.
  {
    plugins: { 'import-x': importX },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      // Names starting with "_" are intentionally unused (for example, Express needs four
      // parameters to recognize an error handler).
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      'import-x/no-default-export': 'error',
    },
  },

  // Tool configuration files whose tools require a default export (constitution VI exception).
  {
    files: ['**/vite.config.ts', '**/vitest.config.ts', 'eslint.config.js', 'commitlint.config.js'],
    rules: {
      'import-x/no-default-export': 'off',
    },
  },

  // Node.js code: backend, shared package, and tool configuration files.
  {
    files: ['backend/**/*.ts', 'packages/shared/**/*.ts', '*.js', '**/*.config.ts'],
    languageOptions: {
      globals: globals.node,
    },
  },

  // Backend layering: routes call services and never import Mongoose models.
  {
    files: ['backend/src/routes/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/models/**', '**/models'],
              message: 'Routes must call services, not models (constitution Principle VI).',
            },
            {
              group: ['mongoose'],
              message: 'Routes must not use Mongoose directly (constitution Principle VI).',
            },
          ],
        },
      ],
    },
  },

  // Frontend React code. dangerouslySetInnerHTML is banned with a core rule, so no React lint
  // plugin is needed (eslint-plugin-react does not support ESLint 10).
  {
    files: ['frontend/**/*.{ts,tsx}'],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'Do not use dangerouslySetInnerHTML; render user text as text (constitution V).',
        },
      ],
    },
  },
  {
    files: ['frontend/**/*.{ts,tsx}'],
    ...reactHooks.configs.flat['recommended-latest'],
  },

  // Turn off formatting rules that Prettier handles.
  prettier,
);
