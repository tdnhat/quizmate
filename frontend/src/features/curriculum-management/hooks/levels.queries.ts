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
		queryKey: keys.curriculums(),
		queryFn: api.listCurriculums,
	});
}
export function useManagedGrades(id: number) {
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: keys.grades(id),
		queryFn: () => api.listGrades(id),
		enabled: !!id,
	});
}
export function useLevelDetail(grade: boolean, id: number) {
	return useQuery({
		queryKey: keys.level(grade, id),
		queryFn: async () => (grade ? api.getGrade(id) : api.getCurriculum(id)),
		enabled: !!id,
		gcTime: 0,
	});
}
export function useManagedTopicDetail(id: number) {
	return useQuery({
		queryKey: keys.topic(id),
		queryFn: () => api.getTopic(id),
		enabled: !!id,
		gcTime: 0,
	});
}
function useLevelMutation<T>(
	grade: boolean,
	mutationFn: (arg: T) => Promise<void>,
	options?: { skipGlobalError?: boolean; id?: number },
) {
	const client = useQueryClient();
	return useMutation({
		meta: { skipGlobalError: options?.skipGlobalError },
		mutationFn,
		onSuccess: (_, input) => {
			const id = typeof input === 'number' ? input : options?.id;
			invalidateCurriculum(client, grade ? 'grade' : 'curriculum', id);
			notify.success(M.saved);
		},
	});
}
export function useDeleteLevel(grade: boolean) {
	return useLevelMutation(grade, grade ? api.deleteGrade : api.deleteCurriculum, {
		skipGlobalError: true,
	});
}
export function useToggleLevel(grade: boolean) {
	return useLevelMutation(grade, grade ? api.toggleGrade : api.toggleCurriculum, {
		skipGlobalError: true,
	});
}
export function useSaveLevel(grade: boolean, id: number) {
	return useLevelMutation(grade, (values: LevelValues) => {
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
	}, { id, skipGlobalError: true });
}
