import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { quizzesKeys } from '@/features/quizzes';
import { libraryKey } from '@/shared/api/library-key';
import { notify } from '@/shared/notify';
import type { DraftVersion } from '@/shared/types/ids';
import { quizStudioApi } from '../api/quiz-studio.api';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import type {
	GenerateQuizRequest,
	SaveQuizDraftRequest,
} from '../models/request/quiz-draft.request';
import { quizStudioKeys } from './quiz-studio.keys';

export function useQuizDraft(id: number | undefined) {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: quizStudioKeys.draft(id ?? 0),
		queryFn: () => quizStudioApi.getDraft(id!),
		enabled: Boolean(id && id > 0),
		refetchOnWindowFocus: false,
		refetchOnReconnect: false,
	});
}

/**
 * Reads the draft from the server into its cache entry, so every reader sees the same copy. A fetch already
 * in flight is cancelled first: it may have started before the change this read is meant to see.
 */
export async function fetchFreshDraft(queryClient: QueryClient, id: number) {
	const queryKey = quizStudioKeys.draft(id);
	await queryClient.cancelQueries({ queryKey });
	return queryClient.fetchQuery({ queryKey, queryFn: () => quizStudioApi.getDraft(id), staleTime: 0 });
}

function invalidateQuizLists(queryClient: QueryClient) {
	void queryClient.invalidateQueries({ queryKey: libraryKey });
	void queryClient.invalidateQueries({ queryKey: quizzesKeys.lists() });
}

/**
 * Autosave runs every few seconds while the author types, so it leaves the Library and quiz lists alone and
 * refreshes them once when the studio closes. A manual save refreshes them at once.
 */
export function useSaveDraftMutation() {
	const queryClient = useQueryClient();
	const listsStale = useRef(false);
	useEffect(() => () => {
		if (listsStale.current) invalidateQuizLists(queryClient);
	}, [queryClient]);

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: ({
			id,
			request,
		}: {
			id?: number;
			request: SaveQuizDraftRequest;
			automatic?: boolean;
		}) => (id ? quizStudioApi.saveDraft(id, request) : quizStudioApi.createDraft(request)),
		onSuccess: (response, variables) => {
			if (!variables.automatic) notify.success(QUIZ_STUDIO_MESSAGES.toasts.draftSaved);
			void queryClient.invalidateQueries({
				queryKey: quizStudioKeys.draft(response.id),
				refetchType: 'none',
			});
			if (variables.automatic) {
				listsStale.current = true;
				return;
			}
			listsStale.current = false;
			invalidateQuizLists(queryClient);
		},
	});
}

export function useManageDraftMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: ({ id, action, version }: {
			id: number;
			action: 'archive' | 'discard';
			version: DraftVersion;
		}) => action === 'archive'
			? quizStudioApi.archive(id, version)
			: quizStudioApi.discardDraft(id, version),
		onSuccess: (_, { id, action }) => {
			invalidateQuizLists(queryClient);
			void queryClient.invalidateQueries({ queryKey: quizStudioKeys.draft(id), refetchType: 'none' });
			void queryClient.invalidateQueries({ queryKey: quizzesKeys.detail(id) });
			notify.success(action === 'archive'
				? QUIZ_STUDIO_MESSAGES.management.archived
				: QUIZ_STUDIO_MESSAGES.management.discarded);
		},
	});
}

export function usePublishQuizMutation() {
	// Studio refreshes queries after tracking confirms completion, including async publishes.
	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: ({
			id,
			expectedDraftVersion,
		}: {
			id: number;
			expectedDraftVersion?: DraftVersion;
		}) => quizStudioApi.publish(id, expectedDraftVersion),
	});
}

export function useGenerateAiDraftMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: (request: GenerateQuizRequest) => quizStudioApi.generateDraft(request),
		onSuccess: () => {
			invalidateQuizLists(queryClient);
			notify.success(QUIZ_STUDIO_MESSAGES.toasts.aiGenerated);
		},
	});
}
