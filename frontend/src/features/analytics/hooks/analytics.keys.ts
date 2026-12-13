import type { Filter } from '../models/analytics';
export const analyticsKeys = {
	skills: (user: number, subject?: number) => ['analytics', user, 'skills', subject] as const,
	mistakes: (user: number, f: Filter, pending: boolean) =>
		['analytics', user, 'mistakes', f, pending] as const,
	heatmap: (user: number, id: number, subject?: number) =>
		['analytics', user, 'heatmap', id, subject] as const,
};
