import type { AssignmentFilter } from '../models/assignments';

export const assignmentKeys = {
	all: ['assignments'] as const,
	upcoming: (user: number) => ['assignments', 'upcoming', user] as const,
	list: (user: number, room: number, filter: AssignmentFilter) =>
		['assignments', 'list', user, room, filter] as const,
	detail: (user: number, id: number) => ['assignments', 'detail', user, id] as const,
	take: (user: number, id: number) => ['assignment-take', user, id] as const,
	submissions: (user: number, id: number) => ['assignments', 'submissions', user, id] as const,
	gradebook: (user: number, room: number) => ['assignments', 'gradebook', user, room] as const,
};
