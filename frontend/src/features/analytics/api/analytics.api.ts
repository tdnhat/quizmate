import { ANALYTICS_ENDPOINTS } from '@/config/api-endpoints';
import { httpClient } from '@/shared/api/http-client';
import type { PagingResult } from '@/shared/types/paging';
import type { ListMistakesRequest } from '../models/request/list-mistakes.request';
import type { CreateRemedialAssignmentRequest } from '../models/request/remedial-assignment.request';
import type { CreateSmartPracticeRequest } from '../models/request/smart-practice.request';
import type { ClassHeatmapResponse } from '../models/response/class-heatmap.response';
import type { MistakeEntryResponse } from '../models/response/mistake-entry.response';
import type { RemedialAssignmentResponse } from '../models/response/remedial-assignment.response';
import type { SkillMapResponse } from '../models/response/skill-map.response';
import type { SmartPracticeResponse } from '../models/response/smart-practice.response';
export interface LearningProgress {
	totalXp: number;
	streakDays: number;
	quizzesToday: number;
	dailyLimit: number;
	dailyGoals: number[];
	resetsAt: string;
}

export const analyticsApi = {
	async progress(signal: AbortSignal) {
		return (await httpClient.get<LearningProgress>(ANALYTICS_ENDPOINTS.progress, { signal })).data;
	},
	async skills(subjectId?: number) {
		return (
			await httpClient.get<SkillMapResponse>(ANALYTICS_ENDPOINTS.skills, {
				params: { subjectId },
			})
		).data;
	},
	async mistakes(f: ListMistakesRequest) {
		return (
			await httpClient.get<PagingResult<MistakeEntryResponse>>(ANALYTICS_ENDPOINTS.mistakes, {
				params: { ...f, pageSize: 10 },
			})
		).data;
	},
	async checkMistake(input: {
		entryId: number;
		wrongCount: number;
		answer: import('@/features/quizzes').AnswerFields & { questionId: number };
	}) {
		return (await httpClient.post<boolean>(ANALYTICS_ENDPOINTS.checkMistake, input)).data;
	},
	async practice(input: CreateSmartPracticeRequest) {
		return (await httpClient.post<SmartPracticeResponse>(ANALYTICS_ENDPOINTS.practice, input))
			.data;
	},
	async heatmap(id: number, subjectId?: number) {
		return (
			await httpClient.get<ClassHeatmapResponse>(ANALYTICS_ENDPOINTS.heatmap(id), {
				params: { subjectId },
			})
		).data;
	},
	async remedial(id: number, input: CreateRemedialAssignmentRequest) {
		return (
			await httpClient.post<RemedialAssignmentResponse>(
				ANALYTICS_ENDPOINTS.remedial(id),
				input,
			)
		).data;
	},
};
