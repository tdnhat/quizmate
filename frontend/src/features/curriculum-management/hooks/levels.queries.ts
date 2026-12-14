import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { curriculumManagementApi as api } from '../api/curriculum-management.api';
import { curriculumManagementKeys as keys } from './curriculum-management.keys';
import { invalidateCurriculum } from './curriculum-management.queries';
import { notify } from '@/shared/notify';
import { LEVEL_MESSAGES as M } from '../configurations/messages.const';
import type { LevelValues } from '../configurations/level.schema';

export function useManagedCurriculums() {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: [...keys.all, 'curriculums'],
		queryFn: api.listCurriculums,
	});
}
export function useManagedGrades(id: number) {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: [...keys.all, 'grades', id],
		queryFn: () => api.listGrades(id),
		enabled: !!id,
	});
}
export function useLevelDetail(grade: boolean, id: number) {
	return useQuery({
		queryKey: [...keys.all, grade ? 'grade' : 'curriculum', id],
		queryFn: async () => (grade ? api.getGrade(id) : api.getCurriculum(id)),
		enabled: !!id,
		gcTime: 0,
	});
}
export function useManagedTopicDetail(id: number) {
	return useQuery({
		queryKey: [...keys.all, 'topic', id],
		queryFn: () => api.getTopic(id),
		enabled: !!id,
		gcTime: 0,
	});
}
function useLevelMutation<T>(
	mutationFn: (arg: T) => Promise<void>,
	options?: { skipGlobalError: boolean },
) {
	const client = useQueryClient();
	return useMutation({
		meta: options,
		mutationFn,
		onSuccess: () => {
			invalidateCurriculum(client);
			notify.success(M.saved);
		},
	});
}
export function useDeleteLevel(grade: boolean) {
	return useLevelMutation(grade ? api.deleteGrade : api.deleteCurriculum, {
		skipGlobalError: true,
	});
}
export function useToggleLevel(grade: boolean) {
	return useLevelMutation(grade ? api.toggleGrade : api.toggleCurriculum, {
		skipGlobalError: true,
	});
}
export function useSaveLevel(grade: boolean, id: number) {
	return useLevelMutation((values: LevelValues) => {
		const common = {
			name: values.name,
			code: values.code,
			displayOrder: Number(values.displayOrder),
		};
		if (grade) {
			const request = {
				...common,
				curriculumId: Number(values.curriculumId),
				educationStage: Number(values.educationStage),
			};
			return id ? api.updateGrade(id, request) : api.createGrade(request);
		}
		const request = {
			...common,
			countryCode: values.countryCode || null,
			description: values.description || null,
		};
		return id ? api.updateCurriculum(id, request) : api.createCurriculum(request);
	}, { skipGlobalError: true });
}
