import type { ClassroomFilter } from '../models/request/classroom.request';
export const classroomKeys = {
	all: ['classrooms'] as const,
	lists: () => [...classroomKeys.all, 'lists'] as const,
	list: (teaching: boolean, filter: ClassroomFilter) =>
		[...classroomKeys.lists(), teaching, filter] as const,
	detail: (id: number) => [...classroomKeys.all, id] as const,
	members: (id: number) => [...classroomKeys.detail(id), 'members'] as const,
	groups: (id: number) => [...classroomKeys.detail(id), 'groups'] as const,
};
