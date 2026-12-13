import type { Filters } from '../models/question-bank';
export const bankKeys = {
	all: ['question-bank'] as const,
	list: (user: number, f: Filters) => ['question-bank', user, 'list', f] as const,
	detail: (user: number, id: number) => ['question-bank', user, 'detail', id] as const,
};
