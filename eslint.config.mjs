// Lint rules. The architecture rules (docs/architecture.md) that can be checked mechanically live here.
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

const restrict = ({ patterns = [], paths = [] }) => ['error', { patterns, paths }];

const deepPackage = {
  group: ['@poker/*/src', '@poker/*/src/**', '@poker/*/test/**'],
  message: 'A2: import a package only through its index, e.g. "@poker/table".',
};
const noApp = { group: ['@/app', '@/app/**'], message: 'W1: only app/ may import app/.' };
const noFeatures = {
  group: ['@/features', '@/features/**'],
  message:
    'W1/W2: features do not import features (not even themselves through the alias). Compose them in app/pages, or move shared code to shared/.',
};
const stayInFeature = {
  group: ['../../*', '../../**'],
  message: 'W2: stay inside the feature. Use "@/shared/..." for shared code.',
};
const featureIndexOnly = {
  group: ['@/features/*/*', '@/features/*/**'],
  message: 'W2: import a feature only through its index, e.g. "@/features/table".',
};
const noReact = [
  { name: 'react', message: 'W5: lib/ files are React-free.' },
  { name: 'react-dom', message: 'W5: lib/ files are React-free.' },
];

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', '**/.wrangler/**', 'packages/review/src/preflopRank.ts'] },
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }], // P2/W7
      'no-console': ['error', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
      'no-restricted-imports': restrict({ patterns: [deepPackage] }),
    },
  },

  // ---- node scripts and config files ----
  {
    files: ['scripts/**', '**/scripts/**', '*.config.*', '**/*.config.*'],
    languageOptions: { globals: globals.node },
    rules: { 'no-console': 'off' },
  },

  // ---- web app ----
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='className'] > Literal:not([value=/^(u-[a-z-]+ ?)+$/])",
          message:
            'C1: styles are CSS Modules. Use className={s.name} or cx(s.a, s.b). Only u-* utilities may be string literals.',
        },
        {
          selector: "JSXAttribute[name.name='className'] > JSXExpressionContainer > TemplateLiteral",
          message: 'C6: build class lists with cx(), not template strings.',
        },
        {
          selector: 'JSXText[value=/[A-Za-z]{2}/]',
          message:
            "I1: words on screen live in the feature's messages.ts. Use t('key') instead of typing the text here.",
        },
        {
          // The brand name is not translated, so it may stay as it is.
          selector:
            "JSXAttribute[name.name=/^(aria-label|title|placeholder|alt|label|text)$/] > Literal[value=/[A-Za-z]{2}/]:not([value='p3poker'])",
          message:
            "I1: labels and tooltips live in the feature's messages.ts. Use t('key') instead of typing the text here.",
        },
      ],
    },
  },
  // shared/ is the bottom layer
  {
    files: ['apps/web/src/shared/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': restrict({ patterns: [deepPackage, noApp, noFeatures] }) },
  },
  // features may use shared/ only
  {
    files: ['apps/web/src/features/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': restrict({ patterns: [deepPackage, noApp, noFeatures, stayInFeature] }) },
  },
  // app/ composes features through their index
  {
    files: ['apps/web/src/app/**/*.{ts,tsx}', 'apps/web/src/main.tsx'],
    rules: { 'no-restricted-imports': restrict({ patterns: [deepPackage, featureIndexOnly] }) },
  },
  // lib/ is pure: no React (W5)
  {
    files: ['apps/web/src/features/*/lib/**/*.ts', 'apps/web/src/shared/lib/**/*.ts'],
    rules: {
      'no-restricted-imports': restrict({
        patterns: [deepPackage, noApp, noFeatures, stayInFeature],
        paths: noReact,
      }),
    },
  },
  // components do no IO themselves (W4)
  {
    files: ['apps/web/src/**/components/**/*.tsx', 'apps/web/src/shared/ui/**/*.tsx', 'apps/web/src/app/**/*.tsx'],
    ignores: ['**/*.test.tsx'],
    rules: { 'no-restricted-globals': ['error', 'fetch', 'WebSocket', 'localStorage', 'sessionStorage'] },
  },

  // ---- worker ----
  {
    files: ['apps/worker/src/**/*.ts'],
    ignores: ['apps/worker/src/table-do/TableDO.ts'],
    rules: {
      'no-restricted-imports': restrict({
        patterns: [deepPackage],
        paths: [{ name: 'cloudflare:workers', message: 'K2: only table-do/TableDO.ts imports cloudflare:workers.' }],
      }),
    },
  },

  // ---- tests ----
  {
    files: ['**/*.test.{ts,tsx}', 'packages/*/test/**', 'apps/web/src/test/**'],
    rules: { 'max-lines': 'off', 'no-restricted-syntax': 'off', 'no-restricted-globals': 'off' },
  },
);
