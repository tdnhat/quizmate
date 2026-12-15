import type { TreasureProgress } from '../models/response/arcade.response';
import { ARCADE_ENDPOINTS } from '@/config/api-endpoints';
import { buildQueryString } from '@/lib/query-string';
import { httpClient } from '@/shared/api/http-client';
import { normalizePagingParams } from '@/shared/api/paging';
import type { PagingParams, PagingResult } from '@/shared/types/paging';
import type { CheckArcadeRequest, StartArcadeRequest } from '../models/request/arcade.request';
import type {
	ArcadeFeedbackResponse,
	ArcadeHistoryResponse,
	ArcadeSessionResponse,
	ArcadeSummaryResponse,
	ArcadeTopicResponse,
} from '../models/response/arcade.response';

export const arcadeApi = {
	async treasure(signal?: AbortSignal) {
		return (await httpClient.get<TreasureProgress>(ARCADE_ENDPOINTS.treasure, { signal })).data;
	},
	async saveTreasure(progress: TreasureProgress) {
		return (await httpClient.put<number>(ARCADE_ENDPOINTS.treasure, progress)).data;
	},
	async topics(signal?: AbortSignal) {
		return (await httpClient.get<ArcadeTopicResponse[]>(ARCADE_ENDPOINTS.topics, { signal }))
			.data;
	},
	async topic(id: number, signal?: AbortSignal) {
		return (await httpClient.get<ArcadeTopicResponse>(ARCADE_ENDPOINTS.topic(id), { signal }))
			.data;
	},
	async start(request: StartArcadeRequest) {
		return (await httpClient.post<number>(ARCADE_ENDPOINTS.sessions, request)).data;
	},
	async session(id: number, signal?: AbortSignal) {
		return (
			await httpClient.get<ArcadeSessionResponse>(ARCADE_ENDPOINTS.session(id), { signal })
		).data;
	},
	async check(id: number, request: CheckArcadeRequest) {
		return (
			await httpClient.post<ArcadeFeedbackResponse>(ARCADE_ENDPOINTS.answers(id), request)
		).data;
	},
	async retry(id: number) {
		return (await httpClient.post<number>(ARCADE_ENDPOINTS.retry(id))).data;
	},
	async finish(id: number) {
		return (await httpClient.post<number>(ARCADE_ENDPOINTS.finish(id))).data;
	},
	async summary(id: number, signal?: AbortSignal) {
		return (
			await httpClient.get<ArcadeSummaryResponse>(ARCADE_ENDPOINTS.summary(id), { signal })
		).data;
	},
	async history(topicId: number | undefined, params: PagingParams = {}, signal?: AbortSignal) {
		const qs = buildQueryString({ topicId, ...normalizePagingParams(params) });
		return (
			await httpClient.get<PagingResult<ArcadeHistoryResponse>>(
				`${ARCADE_ENDPOINTS.history}${qs}`,
				{ signal },
			)
		).data;
	},
};
