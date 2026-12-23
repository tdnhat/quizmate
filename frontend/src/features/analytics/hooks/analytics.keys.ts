import type { ListMistakesRequest } from '../models/request/list-mistakes.request';
export const analyticsKeys = {
	progress: (user: number) => ['analytics', user, 'progress'] as const,
	skills: (user: number, subject?: number) => ['analytics', user, 'skills', subject] as const,
	mistakesRoot: (user: number) => ['analytics', user, 'mistakes'] as const,
	mistakes: (user: number, f: ListMistakesRequest) => ['analytics', user, 'mistakes', f] as const,
	heatmap: (user: number, id: number, subject?: number) =>
		['analytics', user, 'heatmap', id, subject] as const,
};
