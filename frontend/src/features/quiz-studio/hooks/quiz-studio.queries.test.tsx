import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { libraryKey } from '@/shared/api/library-key';
import { quizStudioApi } from '../api/quiz-studio.api';
import type { SaveQuizDraftRequest } from '../models/request/quiz-draft.request';
import { useSaveDraftMutation } from './quiz-studio.queries';

const saved = {
	id: 15,
	draftVersion: 3,
	status: 'Draft' as const,
	publishedId: null,
	hasUnpublishedChanges: true,
	questions: [],
};

function setup() {
	const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
	const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
	const wrapper = ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
	const hook = renderHook(() => useSaveDraftMutation(), { wrapper });
	const libraryRefreshes = () =>
		invalidate.mock.calls.filter(([filters]) => filters?.queryKey === libraryKey).length;
	return { hook, libraryRefreshes };
}

describe('useSaveDraftMutation', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		vi.spyOn(quizStudioApi, 'saveDraft').mockResolvedValue(saved);
	});

	it('leaves the library alone while autosaving and refreshes it once the studio closes', async () => {
		const { hook, libraryRefreshes } = setup();

		await act(() =>
			hook.result.current.mutateAsync({
				id: 15,
				automatic: true,
				request: {} as SaveQuizDraftRequest,
			}),
		);
		await act(() =>
			hook.result.current.mutateAsync({
				id: 15,
				automatic: true,
				request: {} as SaveQuizDraftRequest,
			}),
		);
		expect(libraryRefreshes()).toBe(0);

		hook.unmount();
		expect(libraryRefreshes()).toBe(1);
	});

	it('refreshes the library at once after a manual save and not again on close', async () => {
		const { hook, libraryRefreshes } = setup();

		await act(() =>
			hook.result.current.mutateAsync({ id: 15, request: {} as SaveQuizDraftRequest }),
		);
		expect(libraryRefreshes()).toBe(1);

		hook.unmount();
		expect(libraryRefreshes()).toBe(1);
	});
});
