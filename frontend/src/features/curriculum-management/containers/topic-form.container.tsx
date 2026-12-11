import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { TopicResponse } from '@/features/curriculum';
import { isApiError } from '@/shared/api/api-error';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { notify } from '@/shared/notify';
import { FormDialog } from '@/shared/ui/form-dialog';
import { TOPIC_MESSAGES } from '../configurations/messages.const';
import { topicFormSchema, type TopicFormValues } from '../configurations/subject-form.schema';
import { useSaveTopic } from '../hooks/curriculum-management.queries';
import { toSaveTopicRequest, toTopicFormDefaults } from '../mappers/subject-form.mapper';
import { TopicFormView } from '../views/topic-form.view';

const FORM_FIELDS = ['name', 'parentTopicId', 'description', 'displayOrder'] as const;

export interface TopicFormContainerProps {
	subjectId: number;
	editingTopic: TopicResponse | null;
	topics: TopicResponse[];
	onOpenChange: (open: boolean) => void;
}

export function TopicFormContainer({
	subjectId,
	editingTopic,
	topics,
	onOpenChange,
}: TopicFormContainerProps) {
	const saveMutation = useSaveTopic();
	const form = useForm<TopicFormValues>({
		resolver: zodResolver(topicFormSchema),
		defaultValues: toTopicFormDefaults(editingTopic),
		mode: 'onTouched',
	});

	// A topic cannot be its own parent; the backend rejects deeper cycles.
	const parentOptions = topics.filter(
		(topic) => topic.isOfficial && topic.id !== editingTopic?.id,
	);

	const handleSubmit = form.handleSubmit(async (values) => {
		try {
			await saveMutation.mutateAsync({
				id: editingTopic?.id,
				request: toSaveTopicRequest(subjectId, values),
			});
			onOpenChange(false);
		} catch (error) {
			if (isApiError(error)) {
				if (error.status === 409) {
					form.setError('name', {
						type: 'server',
						message: error.message || TOPIC_MESSAGES.duplicateNameError,
					});
					return;
				}
				if (applyApiFormErrors(error, { setError: form.setError, knownFields: FORM_FIELDS })) {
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
			title={editingTopic ? TOPIC_MESSAGES.formEditTitle : TOPIC_MESSAGES.formCreateTitle}
			description={TOPIC_MESSAGES.formDescription}
			submitText={editingTopic ? TOPIC_MESSAGES.formEditSubmit : TOPIC_MESSAGES.formCreateSubmit}
			isSubmitting={saveMutation.isPending}
			isDirty={form.formState.isDirty}
			onSubmit={handleSubmit}
		>
			<TopicFormView
				control={form.control}
				parentOptions={parentOptions}
				isSubmitting={saveMutation.isPending}
			/>
		</FormDialog>
	);
}
