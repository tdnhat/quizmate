import { SUBJECT_ENDPOINTS, TOPIC_ENDPOINTS } from '@/config/api-endpoints';
import type { ToggleActiveCurriculumItemResponse } from '@/features/curriculum';
import { httpClient } from '@/shared/api/http-client';
import type {
	SaveSubjectRequest,
	SaveTopicRequest,
	SubjectOrderItem,
} from '../models/request/save-curriculum-item.request';

/** Admin writes for official subjects and topics. Reads come from `curriculumApi`. */
export const curriculumManagementApi = {
	async createSubject(request: SaveSubjectRequest): Promise<number> {
		const response = await httpClient.post<number>(SUBJECT_ENDPOINTS.list, request);
		return response.data;
	},

	async updateSubject(id: number, request: SaveSubjectRequest): Promise<void> {
		await httpClient.put(SUBJECT_ENDPOINTS.byId(id), request);
	},

	async toggleSubjectFeatured(id: number): Promise<void> {
		await httpClient.post(SUBJECT_ENDPOINTS.toggleFeatured(id));
	},

	async toggleSubjectActive(id: number): Promise<ToggleActiveCurriculumItemResponse> {
		const response = await httpClient.post<ToggleActiveCurriculumItemResponse>(
			SUBJECT_ENDPOINTS.toggleActive(id),
		);
		return response.data;
	},

	async reorderSubjects(items: SubjectOrderItem[]): Promise<void> {
		await httpClient.patch(SUBJECT_ENDPOINTS.displayOrder, { items });
	},

	async deleteSubject(id: number): Promise<void> {
		await httpClient.delete(SUBJECT_ENDPOINTS.byId(id));
	},

	async createTopic(request: SaveTopicRequest): Promise<number> {
		const response = await httpClient.post<number>(TOPIC_ENDPOINTS.list, request);
		return response.data;
	},

	async updateTopic(id: number, request: SaveTopicRequest): Promise<void> {
		await httpClient.put(TOPIC_ENDPOINTS.byId(id), request);
	},

	async toggleTopicActive(id: number): Promise<ToggleActiveCurriculumItemResponse> {
		const response = await httpClient.post<ToggleActiveCurriculumItemResponse>(
			TOPIC_ENDPOINTS.toggleActive(id),
		);
		return response.data;
	},

	async deleteTopic(id: number): Promise<void> {
		await httpClient.delete(TOPIC_ENDPOINTS.byId(id));
	},
};
