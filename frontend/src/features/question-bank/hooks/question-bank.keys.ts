import type { Filters } from '../models/question-bank';
export const bankKeys = {
	all: ['question-bank'] as const,
	lists: (user: number) => [...bankKeys.all, user, 'list'] as const,
	list: (user: number, f: Filters) => [...bankKeys.lists(user), f] as const,
	detail: (user: number, id: number) => [...bankKeys.all, user, 'detail', id] as const,
};
