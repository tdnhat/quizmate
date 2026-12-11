import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

// Layer boundaries (docs/frontend-v2-plan.md §5.1 and Appendix A.9).
// config → lib → shared → shared/ui → features → layouts → app.
// Imports across layers use the `@/` alias, so core `no-restricted-imports` enforces the
// direction without an import resolver.

/** V1 folders that the V2 foundation must never import. Removed in Phase 8. */
const LEGACY = [
	'@/api/**',
	'@/components/**',
	'@/pages/**',
	'@/services/**',
	'@/types/**',
	'@/utils/**',
	'@/hooks/**',
];

/** Libraries that only one shared module may wrap. */
const WRAPPED = [
	{ name: 'axios', owner: 'src/shared/api' },
	{ name: 'react-hot-toast', owner: 'src/shared/notify' },
	{ name: '@microsoft/signalr', owner: 'src/shared/api/realtime' },
];

/**
 * Builds `no-restricted-imports` options for one folder.
 * @param {string[]} groups import patterns the folder may not use
 * @param {string[]} allowWrapped libraries from WRAPPED the folder may import
 */
const restrict = (groups, allowWrapped = []) => ({
	paths: WRAPPED.filter((w) => !allowWrapped.includes(w.name)).map((w) => ({
		name: w.name,
		message: `Import ${w.name} only inside ${w.owner}; use its wrapper elsewhere.`,
	})),
	patterns: [
		{
			group: groups,
			message: 'Layer boundary: see docs/frontend-v2-plan.md §5.1 and Appendix A.9.',
		},
	],
});

const SHARED_UP = ['@/features/**', '@/layouts/**', '@/app/**', ...LEGACY];

export default tseslint.config(
	{ ignores: ['dist'] },
	{
		extends: [js.configs.recommended, ...tseslint.configs.recommended],
		files: ['**/*.{ts,tsx}'],
		languageOptions: {
			ecmaVersion: 2020,
			globals: globals.browser,
		},
		plugins: {
			'react-hooks': reactHooks,
			'react-refresh': reactRefresh,
		},
		rules: {
			...reactHooks.configs.recommended.rules,
			'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
		},
	},

	// V2 foundation folders: boundaries are errors from the start.
	{
		files: ['src/config/**/*.{ts,tsx}'],
		rules: { 'no-restricted-imports': ['error', restrict(['@/**'])] },
	},
	{
		files: ['src/lib/**/*.{ts,tsx}'],
		// V1 helpers that still import features; split into lib/cn.ts and feature utils in Phase 4.
		ignores: ['src/lib/utils.ts'],
		rules: { 'no-restricted-imports': ['error', restrict(['@/shared/**', ...SHARED_UP])] },
	},
	{
		files: ['src/shared/**/*.{ts,tsx}'],
		rules: { 'no-restricted-imports': ['error', restrict(SHARED_UP)] },
	},
	{
		files: ['src/shared/api/**/*.{ts,tsx}'],
		rules: {
			'no-restricted-imports': [
				'error',
				restrict(SHARED_UP, ['axios', '@microsoft/signalr']),
			],
		},
	},
	{
		files: ['src/shared/notify/**/*.{ts,tsx}'],
		rules: { 'no-restricted-imports': ['error', restrict(SHARED_UP, ['react-hot-toast'])] },
	},
	{
		files: ['src/shared/ui/**/*.{ts,tsx}'],
		rules: {
			'no-restricted-imports': [
				'error',
				restrict(['@/shared/api/**', '@/shared/auth/**', ...SHARED_UP]),
			],
		},
	},
	{
		files: [
			'src/layouts/app-layout/**/*.{ts,tsx}',
			'src/layouts/auth-layout/**/*.{ts,tsx}',
			'src/layouts/play-layout/**/*.{ts,tsx}',
			'src/layouts/public-layout/**/*.{ts,tsx}',
			'src/layouts/pages/**/*.{ts,tsx}',
		],
		rules: { 'no-restricted-imports': ['error', restrict(['@/app/**', ...LEGACY])] },
	},
	{
		files: ['src/app/**/*.{ts,tsx}'],
		// Temporary Phase 4-7 exception: router.tsx mounts V1 pages and legacy contexts until Phase 7 migrates them.
		ignores: ['src/app/router.tsx'],
		rules: { 'no-restricted-imports': ['error', restrict(LEGACY)] },
	},
	{
		files: ['src/{app,config,lib,shared}/**/*.{ts,tsx}'],
		rules: { 'react-hooks/exhaustive-deps': 'error' },
	},

	// Features: another feature only through its index (`@/features/<name>`); inside a feature
	// use relative imports. Warnings until V1 code is migrated (Phase 8 turns them into errors).
	{
		files: ['src/features/**/*.{ts,tsx}'],
		rules: {
			'no-restricted-imports': [
				'warn',
				{
					patterns: [
						{
							group: ['@/features/*/**'],
							message:
								'Import another feature only from @/features/<name> (its index.ts); use relative paths inside a feature.',
						},
						{
							group: ['@/layouts/**', '@/app/**'],
							message: 'Layer boundary: see docs/frontend-v2-plan.md §5.1.',
						},
					],
				},
			],
		},
	},
);
