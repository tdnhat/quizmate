import { useEffect } from 'react';
import { useState } from 'react';
import { SubjectPickerContainer, useTopics } from '@/features/curriculum';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { TopicResponse } from '@/features/curriculum';
import { isApiError } from '@/shared/api/api-error';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { notify } from '@/shared/notify';
import { FormDialog } from '@/shared/ui/form-dialog';
import { LEVEL_MESSAGES as M, TOPIC_MESSAGES } from '../configurations/messages.const';
import { topicFormSchema, type TopicFormValues } from '../configurations/subject-form.schema';
import { useSaveTopic } from '../hooks/curriculum-management.queries';
import { toSaveTopicRequest, toTopicFormDefaults } from '../mappers/subject-form.mapper';
import { TopicFormView } from '../views/topic-form.view';

const FORM_FIELDS = ['name', 'parentTopicId', 'description', 'displayOrder'] as const;

export interface TopicFormContainerProps {
	ownerId?: number;
	subjectId: number;
	editingTopic: TopicResponse | null;
	topics: TopicResponse[];
	onOpenChange: (open: boolean) => void;
}

export function TopicFormContainer({
	ownerId,
	subjectId,
	editingTopic,
	topics,
	onOpenChange,
}: TopicFormContainerProps) {
	const saveMutation = useSaveTopic(ownerId !== undefined);
	const form = useForm<TopicFormValues>({
		resolver: zodResolver(topicFormSchema),
		defaultValues: toTopicFormDefaults(editingTopic),
		mode: 'onTouched',
	});

	const [target, setTarget] = useState<number | null>(subjectId);
	const moved = target !== subjectId;
	const children = !!editingTopic && topics.some((t) => t.parentTopicId === editingTopic.id);
	const destination = useTopics(moved && target ? target : undefined);
	const candidates = moved ? (destination.data ?? []) : topics;
	const byId = new Map(candidates.map((t) => [t.id, t]));
	const parentOptions = candidates.filter((topic) => {
		if (!topic.isActive || (!topic.isOfficial && (!ownerId || topic.ownerId !== ownerId)))
			return false;
		const seen = new Set<number>();
		let ancestor: TopicResponse | undefined = topic;
		while (ancestor) {
			if (ancestor.id === editingTopic?.id || seen.has(ancestor.id)) return false;
			seen.add(ancestor.id);
			ancestor = ancestor.parentTopicId ? byId.get(ancestor.parentTopicId) : undefined;
		}
		return true;
	});

	// Wait until the pending field is enabled again before directing focus to it.
	const { errors, isSubmitting } = form.formState;
	const { setFocus } = form;
	useEffect(() => {
		if (!isSubmitting && errors.name?.type === 'server') setFocus('name');
	}, [isSubmitting, errors.name, setFocus]);

	const handleSubmit = form.handleSubmit(async (values) => {
		if (!target || (moved && children)) return;
		try {
			await saveMutation.mutateAsync({
				id: editingTopic?.id,
				request: toSaveTopicRequest(target, values),
			});
			onOpenChange(false);
		} catch (error) {
			if (isApiError(error)) {
				if (error.status === 409) {
					form.setError('name', {
						type: 'server',
						message: TOPIC_MESSAGES.duplicateNameError,
					});
					return;
				}
				if (
					applyApiFormErrors(error, { setError: form.setError, setFocus: form.setFocus, knownFields: FORM_FIELDS })
				) {
					return;
				}
			}
			notify.error(error);
		}
	});

	return (
		<FormDialog
			open
			onOpenChange={onOpenChange}
			title={
				ownerId
					? editingTopic
						? M.customEdit
						: M.customAdd
					: editingTopic
						? TOPIC_MESSAGES.formEditTitle
						: TOPIC_MESSAGES.formCreateTitle
			}
			description={TOPIC_MESSAGES.formDescription}
			submitText={
				editingTopic ? TOPIC_MESSAGES.formEditSubmit : TOPIC_MESSAGES.formCreateSubmit
			}
			isSubmitting={saveMutation.isPending}
			isDirty={form.formState.isDirty || moved}
			submitDisabled={!target || (children && moved)}
			onSubmit={handleSubmit}
		>
			{editingTopic &&
				(children ? (
					<p className="text-sm text-text-secondary">{M.moveBlocked}</p>
				) : (
					<SubjectPickerContainer
						idPrefix="edit-topic"
						subjectId={target}
						disabled={saveMutation.isPending}
						onSubjectChange={(next) => {
							setTarget(next?.id ?? null);
							form.setValue('parentTopicId', 'none', { shouldDirty: true });
						}}
					/>
				))}
			{destination.isError && <p role="alert">{M.loadError}</p>}
			<TopicFormView
				control={form.control}
				parentOptions={parentOptions}
				isSubmitting={saveMutation.isPending}
			/>
		</FormDialog>
	);
}
