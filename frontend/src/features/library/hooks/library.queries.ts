import { curriculumKeys } from '@/features/curriculum';
import { useRef, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { quizSessionsApi } from '@/features/quiz-sessions';
import { quizStudioApi, quizStudioKeys } from '@/features/quiz-studio';
import { type ListQuizzesRequest, quizzesApi, quizzesKeys } from '@/features/quizzes';
import { notify } from '@/shared/notify';
import { libraryApi } from '../api/library.api';
import { LIBRARY_MESSAGES } from '../configurations/messages.const';
import { libraryKeys } from './library.keys';

export function useMyQuizzes(filter: ListQuizzesRequest) {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: libraryKeys.mine(filter),
		queryFn: () => libraryApi.listMyQuizzes(filter),
		placeholderData: keepPreviousData,
	});
}

export function useSavedQuizzes(page = 1, pageSize = 20) {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: libraryKeys.saved(page, pageSize),
		queryFn: () => libraryApi.listSavedQuizzes({ page, pageSize }),
		placeholderData: keepPreviousData,
	});
}

export function useMyResults(page = 1, pageSize = 10) {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: libraryKeys.results(page, pageSize),
		queryFn: () => quizzesApi.listMyResults({ page, pageSize }),
		placeholderData: keepPreviousData,
	});
}

export function useRecentHostedSessions() {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: libraryKeys.sessions(),
		queryFn: () => quizSessionsApi.listMine(),
		select: (sessions) =>
			[...sessions]
				.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
				.slice(0, 2),
	});
}

export function useHostedSessions(page = 1, pageSize = 20) {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: libraryKeys.sessions(),
		queryFn: () => quizSessionsApi.listMine(),
		select: (sessions) => {
			const byQuiz = new Map<number, typeof sessions>();
			for (const session of sessions) {
				const group = byQuiz.get(session.quizId) ?? [];
				group.push(session);
				byQuiz.set(session.quizId, group);
			}
			const groups = Array.from(byQuiz.values());
			const current = Math.min(page, Math.max(1, Math.ceil(groups.length / pageSize)));
			const start = (current - 1) * pageSize;
			return {
				items: groups.slice(start, start + pageSize),
				totalCount: groups.length,
				page: current,
				pageSize,
			};
		},
	});
}

/** Share one saved page across visible cards. Resolve uncertain membership for larger libraries. */
export function useCardSavedStatus(userId: number, quizId: number) {
	const page = useQuery({
		queryKey: [...libraryKeys.saved(1, 100), userId],
		queryFn: () => libraryApi.listSavedQuizzes({ page: 1, pageSize: 100 }),
		staleTime: 30_000,
		meta: { skipGlobalError: true },
	});
	const found = page.data?.items.some((item) => item.id === quizId);
	const complete = page.data && page.data.items.length >= page.data.totalCount;
	const status = useSavedQuizStatus(quizId, !!page.data && !found && !complete);
	return found ? true : complete ? false : status.data?.isSaved;
}

/** Whether the signed-in user saved this quiz. */
export function useSavedQuizStatus(quizId: number | undefined, enabled = true) {
	return useQuery({
		queryKey: libraryKeys.savedStatus(quizId ?? 0),
		queryFn: () => libraryApi.getSavedQuizStatus(quizId!),
		enabled: Boolean(enabled && quizId),
	});
}

/** Saves or unsaves a quiz and keeps its saved status in the cache; the caller words the toast. */
export function useToggleSavedStatus(desired?: boolean) {
	const queryClient = useQueryClient();
	const busy = useRef(false);
	const mutation = useMutation({
		mutationFn: async (quizId: number) => {
			if (desired !== undefined) {
				const current = await libraryApi.getSavedQuizStatus(quizId);
				if (current.isSaved === desired) return current;
			}
			return libraryApi.toggleSavedQuiz(quizId);
		},
		onSuccess: (result, quizId) => {
			queryClient.setQueryData(libraryKeys.savedStatus(quizId), result);
			return queryClient.invalidateQueries({ queryKey: libraryKeys.all });
		},
		onSettled: () => {
			busy.current = false;
		},
	});

	// Two activations can arrive before React renders the pending state.
	function mutate(...args: Parameters<typeof mutation.mutate>) {
		if (busy.current) return;
		busy.current = true;
		mutation.mutate(...args);
	}

	return { mutate, isPending: mutation.isPending };
}

export function useSavedQuizActions() {
	const queryClient = useQueryClient();
	const busy = useRef(false);
	const [removed, setRemoved] = useState<{ id: number; title: string }>();
	const mutation = useMutation({
		retry: false,
		mutationFn: async ({ id, save }: { id: number; title: string; save: boolean }) => {
			// Another tab may already have applied this change. Never toggle from cached state.
			const current = await libraryApi.getSavedQuizStatus(id);
			if (current.isSaved === save) return { status: current, changed: false };
			const status = await libraryApi.toggleSavedQuiz(id);
			return { status, changed: true };
		},
		onSuccess: ({ status, changed }, { id, title, save }) => {
			queryClient.setQueryData(libraryKeys.savedStatus(id), status);
			if (!save && changed && !status.isSaved) setRemoved({ id, title });
			else if (save && status.isSaved) {
				setRemoved(undefined);
				notify.success(LIBRARY_MESSAGES.toasts.restored);
			}
		},
		onSettled: () => queryClient.invalidateQueries({ queryKey: libraryKeys.all }),
	});

	function change(quiz: { id: number; title: string }, save: boolean) {
		if (busy.current) return;
		busy.current = true;
		mutation.mutate(
			{ id: quiz.id, title: quiz.title, save },
			{
				onSettled: () => {
					busy.current = false;
				},
			},
		);
	}

	return {
		removed,
		pending: mutation.isPending,
		remove: (quiz: { id: number; title: string }) => change(quiz, false),
		undo: () => {
			if (removed) change(removed, true);
		},
	};
}

export function useDuplicateQuiz() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (quizId: number) => quizStudioApi.duplicate(quizId),
		onSuccess: () => {
			notify.success(LIBRARY_MESSAGES.toasts.duplicated);
			void queryClient.invalidateQueries({ queryKey: libraryKeys.all });
		},
	});
}

export function useArchiveQuiz() {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: (quizId: number) => quizStudioApi.archive(quizId),
		onSuccess: () => {
			notify.success(LIBRARY_MESSAGES.toasts.archived);
			void queryClient.invalidateQueries({ queryKey: libraryKeys.all });
		},
	});
}

export function useReactivateQuiz() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (quizId: number) => quizStudioApi.reactivate(quizId),
		onSuccess: () => {
			notify.success(LIBRARY_MESSAGES.toasts.reactivated);
			void queryClient.invalidateQueries({ queryKey: libraryKeys.all });
		},
	});
}

export function useToggleQuizVisibility() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ quizId, isPublic }: { quizId: number; isPublic: boolean }) =>
			quizStudioApi.updateVisibility(quizId, { isPublic }),
		onSuccess: (_data, variables) => {
			notify.success(LIBRARY_MESSAGES.toasts.visibilityUpdated(variables.isPublic));
			void queryClient.invalidateQueries({ queryKey: quizzesKeys.detail(variables.quizId) });
			void queryClient.invalidateQueries({
				queryKey: quizStudioKeys.draft(variables.quizId),
			});
			void queryClient.invalidateQueries({ queryKey: quizzesKeys.lists() });
			void queryClient.invalidateQueries({ queryKey: curriculumKeys.subjects() });
			void queryClient.invalidateQueries({ queryKey: curriculumKeys.subjectSlugs() });
			void queryClient.invalidateQueries({ queryKey: libraryKeys.all });
		},
	});
}

export function useDeleteQuiz() {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: ({ id }: { id: number; title: string }) => quizStudioApi.remove(id),
		onSuccess: (_data, variables) => {
			notify.success(LIBRARY_MESSAGES.toasts.deleted(variables.title));
			void queryClient.invalidateQueries({ queryKey: libraryKeys.all });
		},
	});
}
