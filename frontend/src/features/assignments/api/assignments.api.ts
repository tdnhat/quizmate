import { ASSIGNMENT_ENDPOINTS } from '@/config/api-endpoints';
import type { TakeQuizResponse } from '@/features/quizzes';
import { httpClient } from '@/shared/api/http-client';
import type { PagingResult } from '@/shared/types/paging';
import type { AssignmentInput } from '../models/request/assignment.request';
import type { Assignment, Gradebook, Submission } from '../models/response/assignment.response';

export const assignmentsApi = {
	async mine(page: number, { pageSize = 12, upcoming = false } = {}, signal?: AbortSignal) {
		return (
			await httpClient.get<PagingResult<Assignment>>(ASSIGNMENT_ENDPOINTS.mine, {
				params: { page, pageSize, upcoming },
				signal,
			})
		).data;
	},
	async list(id: number, page: number) {
		return (
			await httpClient.get<PagingResult<Assignment>>(ASSIGNMENT_ENDPOINTS.list(id), {
				params: { page, pageSize: 12 },
			})
		).data;
	},
	async create(id: number, request: AssignmentInput & { quizId: number }) {
		return (await httpClient.post<number>(ASSIGNMENT_ENDPOINTS.list(id), request)).data;
	},
	async gradebook(id: number) {
		return (await httpClient.get<Gradebook>(ASSIGNMENT_ENDPOINTS.gradebook(id))).data;
	},
	async detail(id: number) {
		return (await httpClient.get<Assignment>(ASSIGNMENT_ENDPOINTS.byId(id))).data;
	},
	async update(id: number, request: AssignmentInput) {
		return (await httpClient.put<number>(ASSIGNMENT_ENDPOINTS.byId(id), request)).data;
	},
	async close(id: number) {
		await httpClient.post<number>(ASSIGNMENT_ENDPOINTS.close(id));
	},
	async reopen(id: number) {
		await httpClient.post<number>(ASSIGNMENT_ENDPOINTS.reopen(id));
	},
	async remove(id: number) {
		await httpClient.delete(ASSIGNMENT_ENDPOINTS.byId(id));
	},
	async take(id: number) {
		return (await httpClient.get<TakeQuizResponse>(ASSIGNMENT_ENDPOINTS.take(id))).data;
	},
	async submissions(id: number) {
		return (await httpClient.get<Submission[]>(ASSIGNMENT_ENDPOINTS.submissions(id))).data;
	},
};
