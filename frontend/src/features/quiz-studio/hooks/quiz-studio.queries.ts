import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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

export function useSaveDraftMutation() {
	const queryClient = useQueryClient();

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
			void queryClient.invalidateQueries({ queryKey: libraryKey });
			void queryClient.invalidateQueries({ queryKey: quizzesKeys.lists() });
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
			void queryClient.invalidateQueries({ queryKey: libraryKey });
			void queryClient.invalidateQueries({ queryKey: quizzesKeys.lists() });
			void queryClient.invalidateQueries({ queryKey: quizStudioKeys.draft(id), refetchType: 'none' });
			void queryClient.invalidateQueries({ queryKey: quizzesKeys.detail(id) });
			notify.success(action === 'archive' ? 'Quiz archived.' : 'Draft restored to the published version.');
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
	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: (request: GenerateQuizRequest) => quizStudioApi.generateDraft(request),
		onSuccess: () => {
			notify.success(QUIZ_STUDIO_MESSAGES.toasts.aiGenerated);
		},
	});
}
