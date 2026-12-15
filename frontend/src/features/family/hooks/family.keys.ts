import type { ListWeeklyDigestsRequest } from '../models/request/list-weekly-digests.request';
export const familyKeys = {
	all: ['family'] as const,
	account: (user: number) => ['family', user] as const,
	children: (user: number) => ['family', user, 'children'] as const,
	parents: (user: number) => ['family', user, 'parents'] as const,
	reports: (user: number) => ['family', user, 'reports'] as const,
	dashboard: (user: number, student: number) =>
		['family', user, 'reports', 'dashboard', student] as const,
	digests: (user: number, f: ListWeeklyDigestsRequest) =>
		['family', user, 'reports', 'digests', f] as const,
};
