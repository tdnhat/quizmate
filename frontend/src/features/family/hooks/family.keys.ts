import type { DigestFilter } from '../models/family';
export const familyKeys = {
	all: ['family'] as const,
	account: (user: number) => ['family', user] as const,
	children: (user: number) => ['family', user, 'children'] as const,
	parents: (user: number) => ['family', user, 'parents'] as const,
	reports: (user: number) => ['family', user, 'reports'] as const,
	dashboard: (user: number, student: number) =>
		['family', user, 'reports', 'dashboard', student] as const,
	digests: (user: number, f: DigestFilter) => ['family', user, 'reports', 'digests', f] as const,
};
