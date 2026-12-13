import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { libraryKeys } from '@/features/library';
import { quizSessionsApi } from '@/features/quiz-sessions';
import { notify } from '@/shared/notify';
import { classroomsApi as api } from '../api/classrooms.api';
import { CLASSROOM_MESSAGES as M } from '../configurations/messages.const';
import type { ClassroomFilter, SaveClassroom, SaveGroup } from '../models/classrooms';
import { classroomKeys as keys } from './classrooms.keys';

export function useClassrooms(teaching: boolean, filter: ClassroomFilter) {
	return useQuery({
		refetchOnWindowFocus: 'always',
		queryKey: keys.list(teaching, filter),
		queryFn: () => (teaching ? api.teaching(filter) : api.enrolled(filter)),
	});
}
export function useClassroom(id: number) {
	return useQuery({
		refetchOnWindowFocus: 'always',
		queryKey: keys.detail(id),
		queryFn: () => api.detail(id),
		enabled: id > 0,
		retry: false,
	});
}
export function useClassroomMembers(id: number, enabled: boolean) {
	return useQuery({
		refetchOnWindowFocus: 'always',
		queryKey: keys.members(id),
		queryFn: () => api.members(id),
		enabled,
	});
}
export function useClassroomGroups(id: number, enabled: boolean) {
	return useQuery({
		refetchOnWindowFocus: 'always',
		queryKey: keys.groups(id),
		queryFn: () => api.groups(id),
		enabled,
	});
}

function useRoomChange<T, R>(mutationFn: (input: T) => Promise<R>, id?: number) {
	const client = useQueryClient();
	return useMutation({
		mutationFn,
		meta: { skipGlobalError: true },
		onSuccess: async () => {
			await Promise.all([
				client.invalidateQueries({ queryKey: keys.lists() }),
				id ? client.invalidateQueries({ queryKey: keys.detail(id) }) : undefined,
			]);
		},
	});
}
export function useJoinClassroom() {
	return useRoomChange(api.join);
}
export function useSaveClassroom(id?: number) {
	return useRoomChange(async (request: SaveClassroom) => {
		if (!id) return api.create(request);
		await api.update(id, request);
		return id;
	}, id);
}
export type RoomAction =
	| 'regenerate'
	| 'archive'
	| 'restore'
	| 'deleteRoom'
	| 'removeGroup'
	| 'remove'
	| 'leave'
	| 'withdraw';
export function useRoomAction(id: number, action: RoomAction) {
	const client = useQueryClient();
	const departing = action === 'deleteRoom' || action === 'leave' || action === 'withdraw';
	return useRoomChange(
		async (target: number) => {
			switch (action) {
				case 'archive':
					await api.archive(id);
					break;
				case 'restore':
					await api.reactivate(id);
					break;
				case 'regenerate':
					await api.regenerate(id);
					break;
				case 'deleteRoom':
					await api.deleteRoom(id);
					break;
				case 'removeGroup':
					await api.deleteGroup(id, target);
					break;
				default:
					await api.remove(id, target);
			}
			if (departing) client.removeQueries({ queryKey: keys.detail(id) });
			notify.success(M.updated);
		},
		departing ? undefined : id,
	);
}
export function useApproveMember(id: number) {
	return useRoomChange((studentId: number) => api.approve(id, studentId), id);
}
export function useSaveGroup(id: number, groupId?: number) {
	return useRoomChange(
		(input: SaveGroup & { studentIds: number[] }) =>
			groupId
				? api.updateGroup(id, groupId, { name: input.name, description: input.description })
				: api.createGroup(id, input),
		id,
	);
}
export function useSetMembers(id: number, groupId: number) {
	return useRoomChange((ids: number[]) => api.setMembers(id, groupId, ids), id);
}
export function useClassroomSession(classroomId: number) {
	const client = useQueryClient();
	return useMutation({
		mutationFn: (quizId: number) => quizSessionsApi.create({ quizId, classroomId }),
		meta: { skipGlobalError: true },
		onSuccess: () => {
			void client.invalidateQueries({ queryKey: libraryKeys.sessions() });
		},
	});
}
