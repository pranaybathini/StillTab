// Flat config. Boundary rules enforce docs/ARCHITECTURE.md ("Dependency rules").
// Rules are by path, via `no-restricted-imports`. Each documented exception is a separate, labelled block at the
// bottom so it is visible; remove the block when the code is cleaned up.
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

const msg = (m) => m
const WIDGET_NAMES = [
  'tasks',
  'focus',
  'breathe',
  'notes',
  'intention',
  'gratitude',
  'countdown',
  'clocks',
  'weather',
  'calendar',
  'todoist',
]

// Anything that is not a pure-logic dependency.
const REACT = ['react', 'react/*', 'react-dom', 'react-dom/*', 'lucide-react', 'lucide-react/*']
const CHROME = ['chrome', 'webextension-polyfill', 'wxt', 'wxt/*', '@wxt-dev/*']

const ban = (patterns, paths = []) => ({
  'no-restricted-imports': ['error', { paths, patterns }],
})

const featurePattern = (names, why) => ({
  group: names.flatMap((n) => [`@/features/${n}`, `@/features/${n}/*`, `**/features/${n}`, `**/features/${n}/*`]),
  message: why,
})

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.output/**',
      '**/.wxt/**',
      '**/coverage/**',
      '**/.next/**',
      'apps/web/public/try/**',
      '**/*.tsbuildinfo',
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error', // ARCHITECTURE.md: "no any"
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Forbidden by PRD §14.
      'no-restricted-syntax': [
        'error',
        { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'dangerouslySetInnerHTML is forbidden (PRD §14).' },
      ],
      // Same-folder imports use ./, cross-folder use @/ — no ../.. chains.
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['../../*', '../../../*'], message: 'No ../.. chains; use the @/ alias.' }] },
      ],
    },
  },

  // React hooks (only where React lives)
  {
    files: ['apps/extension/**/*.{ts,tsx}', 'packages/ui/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    // Classic hooks rules only. The React Compiler-era rules in the v7 preset (set-state-in-effect etc.) are style opinions
    // that flag existing, working code; enable them deliberately later.
    rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'warn' },
  },

  // ---- packages/core: pure logic. No React, DOM, chrome, ui or apps. --------------------------------------------------
  {
    files: ['packages/core/**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.node, ...globals.es2024, URL: 'readonly', crypto: 'readonly' } },
    rules: {
      ...ban(
        [
          { group: ['@stilltab/ui', '@stilltab/ui/*'], message: msg('core must not depend on ui.') },
          {
            group: ['@stilltab/extension', '@stilltab/extension/*', '@/*', '**/apps/**'],
            message: msg('core must never import from an app.'),
          },
          { group: REACT, message: msg('core has no React.') },
          { group: CHROME, message: msg('core has no browser extension APIs.') },
          { group: ['**/../**/ui/**'], message: msg('core must not reach into ui.') },
        ],
        REACT.filter((p) => !p.includes('*')).map((name) => ({ name, message: 'core has no React.' })),
      ),
      // Browser-only globals are not allowed in core (URL and crypto are the documented exceptions).
      'no-restricted-globals': [
        'error',
        ...[
          'window',
          'document',
          'localStorage',
          'sessionStorage',
          'chrome',
          'navigator',
          'location',
          'indexedDB',
          'fetch',
          'HTMLElement',
        ].map((name) => ({
          name,
          message: 'core must not use DOM/browser APIs (only URL and crypto are allowed). Pass them in as parameters.',
        })),
      ],
    },
  },
  // Tests may use whatever the test runner provides.
  { files: ['packages/core/**/*.test.ts'], languageOptions: { globals: { ...globals.node } } },

  // ---- packages/ui: tokens, primitives, generic hooks. Nothing from this repo except itself. ------------------------------
  {
    files: ['packages/ui/**/*.{ts,tsx}'],
    rules: ban([
      { group: ['@stilltab/core', '@stilltab/core/*'], message: 'ui is domain-free: it must not import core (shared with the website).' },
      { group: ['@stilltab/extension', '@stilltab/extension/*', '@/*', '**/apps/**'], message: 'ui must never import from an app.' },
      { group: ['../../*', '../../../*'], message: 'No ../.. chains.' },
    ]),
  },

  // ---- apps/extension: shared/* -> @stilltab/* only -------------------------------------------------------------------
  {
    files: ['apps/extension/src/shared/**/*.{ts,tsx}'],
    rules: ban([
      {
        group: ['@/features/*', '@/state/*', '@/app/*', '@/data/*'],
        message: 'shared/* has no feature knowledge: it may import only @stilltab/* and other shared/*.',
      },
      { group: ['../../*', '../../../*'], message: 'No ../.. chains.' },
    ]),
  },
  // state and data must not depend on features or the app root.
  {
    files: ['apps/extension/src/state/**/*.{ts,tsx}', 'apps/extension/src/data/**/*.{ts,tsx}'],
    rules: ban([
      { group: ['@/features/*', '@/app/*'], message: 'state/data sit below features; they must not import features or the app root.' },
      { group: ['../../*', '../../../*'], message: 'No ../.. chains.' },
    ]),
  },
  // features/* never import the composition root.
  {
    files: ['apps/extension/src/features/**/*.{ts,tsx}'],
    rules: ban([
      { group: ['@/app/*', '@/entrypoints/*'], message: 'features must not import the app root or entrypoints.' },
      { group: ['../../*', '../../../*'], message: 'No ../.. chains.' },
    ]),
  },

  // ---- features: no feature imports another, except the widgets runtime (which others may depend on). ----------------------
  {
    files: ['apps/extension/src/features/home/**/*.{ts,tsx}'],
    rules: ban([
      featurePattern(['studio'], 'home must not import studio (features do not import each other).'),
      { group: ['@/app/*', '@/entrypoints/*'], message: 'features must not import the app root or entrypoints.' },
    ]),
  },
  {
    files: ['apps/extension/src/features/studio/**/*.{ts,tsx}'],
    rules: ban([
      featurePattern(['home'], 'studio must not import home (features do not import each other).'),
      { group: ['@/app/*', '@/entrypoints/*'], message: 'features must not import the app root or entrypoints.' },
    ]),
  },
  // widgets: never home/studio; individual widgets never import each other (shell/registry/runtime are the runtime).
  ...['tasks', 'focus', 'breathe', 'notes', 'intention', 'clocks', 'weather'].map((w) => ({
    files: [`apps/extension/src/features/widgets/${w}/**/*.{ts,tsx}`],
    rules: ban([
      featurePattern(['home', 'studio'], 'widgets must not import home or studio.'),
      {
        group: ['tasks', 'focus', 'breathe', 'notes', 'intention', 'clocks', 'weather']
          .filter((o) => o !== w)
          .flatMap((o) => [`@/features/widgets/${o}`, `@/features/widgets/${o}/*`]),
        message: 'Individual widgets do not import each other.',
      },
      { group: ['@/features/widgets/registry'], message: 'Widgets must not import the registry (it imports them).' },
      { group: ['@/app/*', '@/entrypoints/*'], message: 'features must not import the app root or entrypoints.' },
    ]),
  })),
  {
    files: ['apps/extension/src/features/widgets/{shell,runtime}/**/*.{ts,tsx}'],
    rules: ban([
      {
        group: WIDGET_NAMES.flatMap((o) => [`@/features/widgets/${o}`, `@/features/widgets/${o}/*`]),
        message: 'The widget runtime must not import individual widgets (registry.tsx is the seam).',
      },
      featurePattern(['home', 'studio'], 'widgets must not import home or studio.'),
      { group: ['@/app/*', '@/entrypoints/*'], message: 'features must not import the app root or entrypoints.' },
    ]),
  },
  {
    // registry imports the individual widgets (that is its job).
    files: ['apps/extension/src/features/widgets/registry.tsx'],
    rules: ban([
      featurePattern(['home', 'studio'], 'widgets must not import home or studio.'),
      { group: ['@/app/*', '@/entrypoints/*'], message: 'features must not import the app root or entrypoints.' },
    ]),
  },

  // ======================= DOCUMENTED EXCEPTIONS (docs/ARCHITECTURE.md "Known exceptions") ==================================
  // Remove each block when the code is cleaned up; the rules above then apply with no exception.
  {
    // studio/tabs/LayoutTab imports ENGINES from home/Search (to move to data/).
    files: ['apps/extension/src/features/studio/tabs/LayoutTab.tsx'],
    rules: ban([
      { group: ['@/features/home/*', '!@/features/home/Search'], message: 'Only the documented ENGINES import is allowed (EXCEPTION).' },
      { group: ['../../*', '../../../*'], message: 'No ../.. chains.' },
    ]),
  },
  {
    // widgets/shell/Dock imports useFocusRemaining from the focus widget (to expose via the registry).
    files: ['apps/extension/src/features/widgets/shell/Dock.tsx'],
    rules: ban([
      featurePattern(['home', 'studio'], 'widgets must not import home or studio.'),
      { group: ['@/app/*', '@/entrypoints/*'], message: 'features must not import the app root or entrypoints.' },
      // Only the documented focus hook is allowed (EXCEPTION).
      {
        group: ['tasks', 'breathe', 'notes', 'intention', 'clocks', 'weather'].flatMap((o) => [
          `@/features/widgets/${o}`,
          `@/features/widgets/${o}/*`,
        ]),
        message: 'Dock may import only useFocusRemaining from the focus widget (documented EXCEPTION).',
      },
      {
        group: ['@/features/widgets/focus/*', '!@/features/widgets/focus/useFocusRemaining'],
        message: 'Dock may import only useFocusRemaining (EXCEPTION).',
      },
    ]),
  },

  // Config files
  { files: ['*.config.{js,mjs,ts}', 'apps/*/*.config.ts'], languageOptions: { globals: globals.node } },
)
