import type { AssignmentFilter } from '../models/request/assignment.request';

export const assignmentKeys = {
	all: ['assignments'] as const,
	account: (user: number) => [...assignmentKeys.all, user] as const,
	records: (user: number) => [...assignmentKeys.account(user), 'records'] as const,
	upcoming: (user: number) => [...assignmentKeys.records(user), 'upcoming'] as const,
	list: (user: number, room: number, filter: AssignmentFilter) =>
		[...assignmentKeys.records(user), 'list', room, filter] as const,
	detail: (user: number, id: number) => [...assignmentKeys.records(user), 'detail', id] as const,
	attempts: (user: number) => [...assignmentKeys.account(user), 'take'] as const,
	take: (user: number, id: number) => [...assignmentKeys.attempts(user), id] as const,
	submissions: (user: number, id: number) =>
		[...assignmentKeys.records(user), 'submissions', id] as const,
	gradebook: (user: number, room: number) =>
		[...assignmentKeys.records(user), 'gradebook', room] as const,
};
