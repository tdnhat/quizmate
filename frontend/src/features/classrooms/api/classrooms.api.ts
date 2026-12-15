import { CLASSROOM_ENDPOINTS } from '@/config/api-endpoints';
import { httpClient } from '@/shared/api/http-client';
import type { PagingResult } from '@/shared/types/paging';
import type { ClassroomFilter, SaveClassroom, SaveGroup } from '../models/request/classroom.request';
import type { Classroom, Group, Member, JoinResult } from '../models/response/classroom.response';
export const classroomsApi = {
	async teaching(params: ClassroomFilter) {
		return (
			await httpClient.get<PagingResult<Classroom>>(CLASSROOM_ENDPOINTS.teaching, { params })
		).data;
	},
	async enrolled(params: ClassroomFilter) {
		return (
			await httpClient.get<PagingResult<Classroom>>(CLASSROOM_ENDPOINTS.enrolled, { params })
		).data;
	},
	async detail(id: number) {
		return (await httpClient.get<Classroom>(CLASSROOM_ENDPOINTS.byId(id))).data;
	},
	async create(request: SaveClassroom) {
		return (await httpClient.post<number>(CLASSROOM_ENDPOINTS.list, request)).data;
	},
	async update(id: number, request: SaveClassroom) {
		await httpClient.put<number>(CLASSROOM_ENDPOINTS.byId(id), request);
	},
	async archive(id: number) {
		await httpClient.post<number>(CLASSROOM_ENDPOINTS.archive(id));
	},
	async reactivate(id: number) {
		await httpClient.post<number>(CLASSROOM_ENDPOINTS.reactivate(id));
	},
	async deleteRoom(id: number) {
		await httpClient.delete(CLASSROOM_ENDPOINTS.byId(id));
	},
	async join(joinCode: string) {
		return (await httpClient.post<JoinResult>(CLASSROOM_ENDPOINTS.join, { joinCode })).data;
	},
	async regenerate(id: number) {
		await httpClient.post<string>(CLASSROOM_ENDPOINTS.regenerate(id));
	},
	async members(id: number) {
		return (await httpClient.get<Member[]>(CLASSROOM_ENDPOINTS.members(id))).data;
	},
	async approve(id: number, studentId: number) {
		await httpClient.post(CLASSROOM_ENDPOINTS.approve(id, studentId));
	},
	async remove(id: number, studentId: number) {
		await httpClient.delete(CLASSROOM_ENDPOINTS.member(id, studentId));
	},
	async groups(id: number) {
		return (await httpClient.get<Group[]>(CLASSROOM_ENDPOINTS.groups(id))).data;
	},
	async createGroup(id: number, request: SaveGroup & { studentIds: number[] }) {
		await httpClient.post<number>(CLASSROOM_ENDPOINTS.groups(id), request);
	},
	async updateGroup(id: number, groupId: number, request: SaveGroup) {
		await httpClient.put<number>(CLASSROOM_ENDPOINTS.group(id, groupId), request);
	},
	async deleteGroup(id: number, groupId: number) {
		await httpClient.delete(CLASSROOM_ENDPOINTS.group(id, groupId));
	},
	async setMembers(id: number, groupId: number, studentIds: number[]) {
		await httpClient.put(CLASSROOM_ENDPOINTS.groupMembers(id, groupId), { studentIds });
	},
};
