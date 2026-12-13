import {
	CURRICULUM_ENDPOINTS,
	GRADE_ENDPOINTS,
	SUBJECT_ENDPOINTS,
	TOPIC_ENDPOINTS,
} from '@/config/api-endpoints';
import type {
	CurriculumResponse,
	GradeResponse,
	TopicResponse,
	ToggleActiveCurriculumItemResponse,
} from '@/features/curriculum';
import { httpClient } from '@/shared/api/http-client';
import type {
	SaveGradeRequest,
	SaveCurriculumRequest,
	SaveSubjectRequest,
	SaveTopicRequest,
	SubjectOrderItem,
} from '../models/request/save-curriculum-item.request';

export const curriculumManagementApi = {
	async listCurriculums() {
		return (
			await httpClient.get<CurriculumResponse[]>(CURRICULUM_ENDPOINTS.list, {
				params: { includeInactive: true },
			})
		).data;
	},
	async listGrades(id: number) {
		return (
			await httpClient.get<GradeResponse[]>(CURRICULUM_ENDPOINTS.grades(id), {
				params: { includeInactive: true },
			})
		).data;
	},
	async getTopic(id: number) {
		return (await httpClient.get<TopicResponse>(TOPIC_ENDPOINTS.byId(id))).data;
	},
	async createCustomTopic(request: SaveTopicRequest) {
		return (await httpClient.post<number>(TOPIC_ENDPOINTS.custom, request)).data;
	},
	async updateCustomTopic(id: number, request: SaveTopicRequest) {
		await httpClient.put(TOPIC_ENDPOINTS.customById(id), request);
	},
	async deleteCustomTopic(id: number) {
		await httpClient.delete(TOPIC_ENDPOINTS.customById(id));
	},

	async getCurriculum(id: number) {
		return (
			await httpClient.get<CurriculumResponse>(CURRICULUM_ENDPOINTS.byId(id), {
				params: { includeInactive: true },
			})
		).data;
	},
	async createCurriculum(request: SaveCurriculumRequest) {
		await httpClient.post<number>(CURRICULUM_ENDPOINTS.list, request);
	},
	async updateCurriculum(id: number, request: SaveCurriculumRequest) {
		await httpClient.put<number>(CURRICULUM_ENDPOINTS.byId(id), request);
	},
	async toggleCurriculum(id: number) {
		await httpClient.post<ToggleActiveCurriculumItemResponse>(
			CURRICULUM_ENDPOINTS.toggleActive(id),
		);
	},
	async deleteCurriculum(id: number) {
		await httpClient.delete(CURRICULUM_ENDPOINTS.byId(id));
	},

	async getGrade(id: number) {
		return (
			await httpClient.get<GradeResponse>(GRADE_ENDPOINTS.byId(id), {
				params: { includeInactive: true },
			})
		).data;
	},
	async createGrade(request: SaveGradeRequest) {
		await httpClient.post<number>(GRADE_ENDPOINTS.list, request);
	},
	async updateGrade(id: number, request: SaveGradeRequest) {
		await httpClient.put<number>(GRADE_ENDPOINTS.byId(id), request);
	},
	async toggleGrade(id: number) {
		await httpClient.post<ToggleActiveCurriculumItemResponse>(GRADE_ENDPOINTS.toggleActive(id));
	},
	async deleteGrade(id: number) {
		await httpClient.delete(GRADE_ENDPOINTS.byId(id));
	},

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
