import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyticsApi } from '../api/analytics.api';
import type { SkillMapResponse } from '../models/response/skill-map.response';
import { useLearning } from './analytics.queries';

vi.mock('@/shared/auth/use-session', () => ({ useSession: () => ({ user: { id: 7 } }) }));

const skillMap = (hasPendingAnalytics: boolean): SkillMapResponse => ({
	studentId: 7,
	hasAttempts: true,
	hasPendingAnalytics,
	overallMastery: 0,
	strengths: [],
	weaknesses: [],
	items: [],
});

describe('useLearning', () => {
	afterEach(() => vi.restoreAllMocks());

	it('refreshes the mistakes in place once pending analytics finish', async () => {
		const skills = vi
			.spyOn(analyticsApi, 'skills')
			.mockResolvedValueOnce(skillMap(true))
			.mockResolvedValue(skillMap(false));
		const mistakes = vi
			.spyOn(analyticsApi, 'mistakes')
			.mockResolvedValue({ items: [], totalCount: 0, page: 1, pageSize: 10 });
		const client = new QueryClient();
		const wrapper = ({ children }: { children: ReactNode }) => (
			<QueryClientProvider client={client}>{children}</QueryClientProvider>
		);

		const statuses: string[] = [];
		const { result } = renderHook(
			() => {
				const learning = useLearning({ page: 1, includeResolved: false });
				statuses.push(learning.mistakes.status);
				return learning;
			},
			{ wrapper },
		);
		await waitFor(() => expect(result.current.skills.data?.hasPendingAnalytics).toBe(true));
		await waitFor(() => expect(mistakes).toHaveBeenCalledTimes(1));

		await result.current.skills.refetch();
		await waitFor(() => expect(result.current.skills.data?.hasPendingAnalytics).toBe(false));
		await waitFor(() => expect(mistakes).toHaveBeenCalledTimes(2));
		expect(skills).toHaveBeenCalledTimes(2);
		// The list keeps its rows while it refetches instead of loading under a new key.
		expect(statuses.slice(statuses.indexOf('success'))).not.toContain('pending');
	});
});
