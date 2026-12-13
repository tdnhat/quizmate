import { ANALYTICS_ENDPOINTS } from '@/config/api-endpoints';
import { httpClient } from '@/shared/api/http-client';
import type { PagingResult } from '@/shared/types/paging';
import type {
	SkillMap,
	Filter,
	Mistake,
	PracticeInput,
	Practice,
	Heatmap,
	RemedialInput,
	Remedial,
} from '../models/analytics';
export const analyticsApi = {
	async skills(subjectId?: number) {
		return (
			await httpClient.get<SkillMap>(ANALYTICS_ENDPOINTS.skills, { params: { subjectId } })
		).data;
	},
	async mistakes(f: Filter) {
		return (
			await httpClient.get<PagingResult<Mistake>>(ANALYTICS_ENDPOINTS.mistakes, {
				params: { ...f, pageSize: 10 },
			})
		).data;
	},
	async practice(input: PracticeInput) {
		return (await httpClient.post<Practice>(ANALYTICS_ENDPOINTS.practice, input)).data;
	},
	async heatmap(id: number, subjectId?: number) {
		return (
			await httpClient.get<Heatmap>(ANALYTICS_ENDPOINTS.heatmap(id), {
				params: { subjectId },
			})
		).data;
	},
	async remedial(id: number, input: RemedialInput) {
		return (await httpClient.post<Remedial>(ANALYTICS_ENDPOINTS.remedial(id), input)).data;
	},
};
