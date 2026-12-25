import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';
import type { PagingResult, QuizSummaryItem } from '@/features/discover/discover.types';

export interface StudioAnswerDraft {
	id?: number;
	text: string;
	isCorrect: boolean;
	explanation?: string | null;
}

export interface StudioQuestionDraft {
	id?: number;
	text: string;
	questionType: string;
	cognitiveLevel: string;
	points: number;
	explanation?: string | null;
	answers: StudioAnswerDraft[];
}

export interface StudioQuizDraft {
	id: number;
	title: string;
	description?: string | null;
	subjectId?: number;
	primaryTopicId?: number | null;
	timeMinutes?: number | null;
	passingScore: number;
	isPublic: boolean;
	status: string;
	version?: number;
	hasUnpublishedChanges?: boolean;
	questions: StudioQuestionDraft[];
}

export interface QuestionBankItem {
	id: number;
	text: string;
	subjectId: number;
	subjectName?: string;
	topicId?: number | null;
	topicName?: string | null;
	isCustomTopic?: boolean;
	questionType: string;
	cognitiveLevel: string;
	points: number;
	usageCount?: number;
	correctRatePercent?: number | null;
}

export interface MatrixAvailabilityCell {
	topicId: number;
	cognitiveLevel: string;
	availableCount: number;
}

export interface MatrixAvailabilityResponse {
	subjectId: number;
	scope: string;
	cells: MatrixAvailabilityCell[];
	totalAvailable: number;
}

export interface PublishValidationResult {
	isValid: boolean;
	errors: Array<{ questionIndex: number; field: string; message: string }>;
}

export function useMyStudioQuizzesQuery() {
	return useQuery({
		queryKey: ['studio-quizzes-mine'],
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<QuizSummaryItem>>('/quizzes/mine', {
				params: { pageNumber: 1, pageSize: 50 },
			});
			return res.data;
		},
	});
}

export function useStudioDraftQuery(quizId: string | undefined) {
	return useQuery({
		queryKey: ['studio-draft', quizId],
		enabled: Boolean(quizId),
		retry: false,
		queryFn: async () => {
			const res = await httpClient.get<StudioQuizDraft>(`/quizzes/${quizId}/draft`);
			return res.data;
		},
	});
}

export function useCreateBlankDraftMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (payload: { title: string; subjectId: number }) => {
			const res = await httpClient.post<{ id: number; version?: number }>('/quizzes/drafts', {
				title: payload.title,
				subjectId: payload.subjectId,
				passingScore: 50,
				isPublic: false,
				questions: [],
			});
			return res.data;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['studio-quizzes-mine'] });
		},
	});
}

export function useSaveDraftMutation(quizId: string | undefined) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (payload: {
			title: string;
			description?: string | null;
			subjectId?: number;
			passingScore: number;
			isPublic: boolean;
			expectedDraftVersion?: number;
			questions: StudioQuestionDraft[];
		}) => {
			const res = await httpClient.put<{ id: number; version?: number }>(
				`/quizzes/${quizId}/draft`,
				payload,
			);
			return res.data;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['studio-quizzes-mine'] });
		},
	});
}

export function usePublishQuizMutation(quizId: string | undefined) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async () => {
			const res = await httpClient.post(`/quizzes/${quizId}/publish`);
			return res.data;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['studio-draft', quizId] });
			void queryClient.invalidateQueries({ queryKey: ['studio-quizzes-mine'] });
		},
	});
}

export function usePublishValidationQuery(quizId: string | undefined, enabled: boolean) {
	return useQuery({
		queryKey: ['publish-validation', quizId],
		enabled: Boolean(quizId) && enabled,
		queryFn: async () => {
			const res = await httpClient.get<PublishValidationResult>(`/quizzes/${quizId}/publish-validation`);
			return res.data;
		},
	});
}

export function useQuestionBankQuery(scope: 'All' | 'Mine' | 'Public', search = '') {
	return useQuery({
		queryKey: ['question-bank', scope, search],
		queryFn: async () => {
			const res = await httpClient.get<PagingResult<QuestionBankItem>>('/question-bank', {
				params: { scope, search: search || undefined, pageNumber: 1, pageSize: 50 },
			});
			return res.data;
		},
	});
}

export function useImportFromBankMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async ({ quizId, questionBankItemIds }: { quizId: number; questionBankItemIds: number[] }) => {
			await httpClient.post(`/quizzes/${quizId}/questions/import-from-bank`, {
				questionBankItemIds,
			});
		},
		onSuccess: (_, vars) => {
			void queryClient.invalidateQueries({ queryKey: ['studio-draft', String(vars.quizId)] });
		},
	});
}

/** Wired directly to BE P0-2 `POST /api/question-bank/matrix-availability`. */
export function useMatrixAvailabilityQuery(subjectId: number | null, scope: string) {
	return useQuery({
		queryKey: ['matrix-availability', subjectId, scope],
		enabled: Boolean(subjectId),
		queryFn: async () => {
			const res = await httpClient.post<MatrixAvailabilityResponse>(
				'/question-bank/matrix-availability',
				{ subjectId, scope },
			);
			return res.data;
		},
	});
}

export function useGenerateFromMatrixMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (payload: {
			title: string;
			subjectId: number;
			scope: string;
			rules: Array<{ topicId: number; cognitiveLevel: string; count: number }>;
		}) => {
			const levels: Record<string, number> = { Remember: 0, Understand: 1, Apply: 2, Analyze: 3 };
			const res = await httpClient.post<number>('/quizzes/generate-from-matrix', {
				...payload,
				rules: payload.rules.map((rule) => ({ ...rule, cognitiveLevel: levels[rule.cognitiveLevel] })),
			});
			return res.data;
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ['studio-quizzes-mine'] });
		},
	});
}

/** Wired directly to BE P0-3 selective apply (`questionIndices`). */
export function useApplyAiProposalMutation() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (payload: {
			conversationId: number;
			messageId: number;
			quizId: number;
			expectedDraftVersion?: number;
			questionIndices?: number[];
		}) => {
			const res = await httpClient.post(
				`/ai-conversations/${payload.conversationId}/messages/${payload.messageId}/apply`,
				{
					quizId: payload.quizId,
					expectedDraftVersion: payload.expectedDraftVersion,
					questionIndices: payload.questionIndices,
				},
			);
			return res.data;
		},
		onSuccess: (_, vars) => {
			void queryClient.invalidateQueries({ queryKey: ['studio-draft', String(vars.quizId)] });
		},
	});
}
