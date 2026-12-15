import { FAMILY_ENDPOINTS } from '@/config/api-endpoints';
import { httpClient } from '@/shared/api/http-client';
import type { PagingResult } from '@/shared/types/paging';
import type { ListWeeklyDigestsRequest } from '../models/request/list-weekly-digests.request';
import type { CreateManagedChildRequest } from '../models/request/managed-child.request';
import type { ChildDashboardResponse } from '../models/response/child-dashboard.response';
import type {
	FamilyInviteResponse,
	LinkedChildResponse,
	LinkedParentResponse,
} from '../models/response/family-link.response';
import type { WeeklyDigestResponse } from '../models/response/weekly-digest.response';
export const familyApi = {
	async children(signal: AbortSignal) {
		return (await httpClient.get<LinkedChildResponse[]>(FAMILY_ENDPOINTS.children, { signal }))
			.data;
	},
	async parents(signal: AbortSignal) {
		return (await httpClient.get<LinkedParentResponse[]>(FAMILY_ENDPOINTS.parents, { signal }))
			.data;
	},
	async invite() {
		return (await httpClient.post<FamilyInviteResponse>(FAMILY_ENDPOINTS.invite)).data;
	},
	async accept(inviteCode: string) {
		await httpClient.post(FAMILY_ENDPOINTS.accept, { inviteCode });
	},
	async revoke(id: number) {
		await httpClient.delete(FAMILY_ENDPOINTS.link(id));
	},
	async create(input: CreateManagedChildRequest) {
		await httpClient.post(FAMILY_ENDPOINTS.children, input);
	},
	async reset(id: number, newPassword: string) {
		await httpClient.post(FAMILY_ENDPOINTS.reset(id), { newPassword });
	},
	async upgrade(id: number, email: string) {
		await httpClient.post(FAMILY_ENDPOINTS.upgrade(id), { email });
	},
	async complete(token: string, newPassword: string) {
		await httpClient.post(
			FAMILY_ENDPOINTS.complete,
			{ token, newPassword },
			{ authMode: 'none' },
		);
	},
	async dashboard(id: number, signal: AbortSignal) {
		return (
			await httpClient.get<ChildDashboardResponse>(FAMILY_ENDPOINTS.dashboard(id), { signal })
		).data;
	},
	async digests(filter: ListWeeklyDigestsRequest, signal: AbortSignal) {
		return (
			await httpClient.get<PagingResult<WeeklyDigestResponse>>(FAMILY_ENDPOINTS.digests, {
				params: { ...filter, pageSize: 8 },
				signal,
			})
		).data;
	},
	async read(id: number) {
		await httpClient.post(FAMILY_ENDPOINTS.read(id));
	},
};
