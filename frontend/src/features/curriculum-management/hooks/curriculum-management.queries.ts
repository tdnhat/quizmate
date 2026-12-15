import { moveSubject } from '../models/view/subject-order.model';
import {
	type QueryClient,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query';
import {
	curriculumApi,
	curriculumKeys,
	type ListSubjectsRequest,
	type SubjectResponse,
	type TopicResponse,
} from '@/features/curriculum';
import { notify } from '@/shared/notify';
import type { PagingResult } from '@/shared/types/paging';
import { curriculumManagementApi } from '../api/curriculum-management.api';
import { SUBJECT_TOAST_MESSAGES, TOPIC_TOAST_MESSAGES } from '../configurations/messages.const';
import type {
	SaveSubjectRequest,
	SaveTopicRequest,
} from '../models/request/save-curriculum-item.request';
import { curriculumManagementKeys } from './curriculum-management.keys';

export function invalidateCurriculum(
	client: QueryClient,
	change: 'curriculum' | 'grade' | 'subject' | 'topic',
	id?: number,
) {
	const managed = curriculumManagementKeys;
	const browse = curriculumKeys;
	const refresh = (queryKey: readonly unknown[]) => void client.invalidateQueries({ queryKey });

	// Parent lists include active child counts. Grades also show the curriculum code.
	if (change === 'curriculum' || change === 'grade') {
		refresh(managed.curriculums());
		refresh(browse.curriculums());
		if (id) refresh(managed.level(change === 'grade', id));
	}
	if (change !== 'topic') {
		refresh(managed.gradeLists());
		refresh(browse.gradeLists());
	}
	if (change !== 'curriculum') {
		refresh(managed.subjectLists());
		refresh(browse.subjects());
		refresh(browse.gradeSubjectLists());
		refresh(browse.subjectDetails());
		// Slug keys also prefix quiz lists, whose contents did not change.
		const slugs = browse.subjectSlugs();
		void client.invalidateQueries({
			queryKey: slugs,
			predicate: (query) => query.queryKey.length === slugs.length + 1,
		});
	}
	if (change === 'topic') {
		// Editing can move a topic to another subject.
		refresh(managed.topicLists());
		refresh(browse.topicLists());
		if (id) refresh(managed.topic(id));
	}
}

export function useManagedSubjects(filter: ListSubjectsRequest) {
	return useQuery({
		queryKey: curriculumManagementKeys.subjectList(filter),
		queryFn: () => curriculumApi.listSubjects(filter),
		meta: { skipGlobalError: true },
	});
}

export function useManagedTopics(subjectId: number) {
	return useQuery({
		queryKey: curriculumManagementKeys.topics(subjectId),
		queryFn: () => curriculumApi.listTopics(subjectId),
	});
}

export function useSaveSubject() {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: async ({ id, request }: { id?: number; request: SaveSubjectRequest }) => {
			if (id) {
				await curriculumManagementApi.updateSubject(id, request);
				return id;
			}
			return curriculumManagementApi.createSubject(request);
		},
		onSuccess: (_data, variables) => {
			notify.success(
				variables.id
					? SUBJECT_TOAST_MESSAGES.updated(variables.request.name)
					: SUBJECT_TOAST_MESSAGES.created(variables.request.name),
			);
			invalidateCurriculum(queryClient, 'subject');
		},
	});
}

/** Optimistic flip of one boolean on every cached subject page; rolled back on error. Callers report the error. */
function useToggleSubjectFlag(
	flag: 'isFeatured' | 'isActive',
	request: (subject: SubjectResponse) => Promise<unknown>,
	successMessage: (subject: SubjectResponse) => string,
) {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: ({ subject }: { subject: SubjectResponse }) => request(subject),
		onMutate: async ({ subject }) => {
			const listKey = curriculumManagementKeys.subjectLists();
			await queryClient.cancelQueries({ queryKey: listKey });
			const snapshots = queryClient.getQueriesData<PagingResult<SubjectResponse>>({
				queryKey: listKey,
			});
			queryClient.setQueriesData<PagingResult<SubjectResponse>>(
				{ queryKey: listKey },
				(old) =>
					old
						? {
								...old,
								items: old.items.map((item) =>
									item.id === subject.id
										? { ...item, [flag]: !item[flag] }
										: item,
								),
							}
						: old,
			);
			return { snapshots };
		},
		onError: (_error, _vars, context) => {
			context?.snapshots.forEach(([key, data]) =>
				queryClient.setQueryData<PagingResult<SubjectResponse>>(key, data),
			);
		},
		onSuccess: (_data, { subject }) => notify.success(successMessage(subject)),
		onSettled: () => invalidateCurriculum(queryClient, 'subject'),
	});
}

export function useToggleSubjectFeatured() {
	return useToggleSubjectFlag(
		'isFeatured',
		(subject) => curriculumManagementApi.toggleSubjectFeatured(subject.id),
		(subject) => SUBJECT_TOAST_MESSAGES.featuredUpdated(subject.name),
	);
}

export function useToggleSubjectActive() {
	return useToggleSubjectFlag(
		'isActive',
		(subject) => curriculumManagementApi.toggleSubjectActive(subject.id),
		(subject) =>
			subject.isActive
				? SUBJECT_TOAST_MESSAGES.deactivated(subject.name)
				: SUBJECT_TOAST_MESSAGES.activated(subject.name),
	);
}

export function useReorderSubjects() {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: async ({ subject, delta }: { subject: SubjectResponse; delta: -1 | 1 }) => {
			const rows = await curriculumApi.listGradeSubjects(subject.gradeId);
			const changes = moveSubject(rows, subject.id, delta);
			if (changes.length) await curriculumManagementApi.reorderSubjects(changes);
		},
		onSuccess: () => invalidateCurriculum(queryClient, 'subject'),
	});
}

export function useDeleteSubject() {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: ({ subject }: { subject: SubjectResponse }) =>
			curriculumManagementApi.deleteSubject(subject.id),
		onSuccess: (_data, { subject }) => {
			notify.success(SUBJECT_TOAST_MESSAGES.deleted(subject.name));
			invalidateCurriculum(queryClient, 'subject');
		},
	});
}

export function useSaveTopic(custom = false) {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: async ({ id, request }: { id?: number; request: SaveTopicRequest }) => {
			if (id) {
				if (custom) await curriculumManagementApi.updateCustomTopic(id, request);
				else await curriculumManagementApi.updateTopic(id, request);
				return id;
			}
			return custom
				? curriculumManagementApi.createCustomTopic(request)
				: curriculumManagementApi.createTopic(request);
		},
		onSuccess: (_data, variables) => {
			notify.success(
				variables.id
					? TOPIC_TOAST_MESSAGES.updated(variables.request.name)
					: TOPIC_TOAST_MESSAGES.created(variables.request.name),
			);
			invalidateCurriculum(queryClient, 'topic', variables.id);
		},
	});
}

export function useDeactivateTopic() {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: ({ topic }: { topic: TopicResponse }) =>
			curriculumManagementApi.toggleTopicActive(topic.id),
		onSuccess: (_data, { topic }) => {
			notify.success(TOPIC_TOAST_MESSAGES.deactivated(topic.name));
			invalidateCurriculum(queryClient, 'topic', topic.id);
		},
	});
}

export function useDeleteTopic() {
	const queryClient = useQueryClient();

	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: ({ topic }: { topic: TopicResponse }) =>
			topic.isOfficial
				? curriculumManagementApi.deleteTopic(topic.id)
				: curriculumManagementApi.deleteCustomTopic(topic.id),
		onSuccess: (_data, { topic }) => {
			notify.success(TOPIC_TOAST_MESSAGES.deleted(topic.name));
			invalidateCurriculum(queryClient, 'topic', topic.id);
		},
	});
}
