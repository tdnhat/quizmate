import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { type SubjectResponse, useCurriculums, useGrades } from '@/features/curriculum';
import { isApiError } from '@/shared/api/api-error';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { notify } from '@/shared/notify';
import { FormDialog } from '@/shared/ui/form-dialog';
import { SUBJECT_FORM_MESSAGES } from '../configurations/messages.const';
import { subjectFormSchema, type SubjectFormValues } from '../configurations/subject-form.schema';
import { useSaveSubject } from '../hooks/curriculum-management.queries';
import { toSaveSubjectRequest, toSubjectFormDefaults } from '../mappers/subject-form.mapper';
import { SubjectFormView } from '../views/subject-form.view';

const FORM_FIELDS = [
	'gradeId',
	'name',
	'description',
	'colorPreset',
	'icon',
	'displayOrder',
] as const;

export interface SubjectFormContainerProps {
	open: boolean;
	editingSubject: SubjectResponse | null;
	onOpenChange: (open: boolean) => void;
}

export function SubjectFormContainer({
	open,
	editingSubject,
	onOpenChange,
}: SubjectFormContainerProps) {
	const saveMutation = useSaveSubject();

	const form = useForm<SubjectFormValues>({
		resolver: zodResolver(subjectFormSchema),
		defaultValues: toSubjectFormDefaults(editingSubject),
		mode: 'onTouched',
	});

	const curriculumId = useWatch({ control: form.control, name: 'curriculumId' });
	const curriculums = useCurriculums();
	const grades = useGrades(curriculumId || undefined);

	// Wait until the pending field is enabled again before directing focus to it.
	const { errors, isSubmitting } = form.formState;
	const { setFocus } = form;
	useEffect(() => {
		if (!isSubmitting && errors.name?.type === 'server') setFocus('name');
	}, [isSubmitting, errors.name, setFocus]);

	const handleSubmit = form.handleSubmit(async (values) => {
		try {
			await saveMutation.mutateAsync({
				id: editingSubject?.id,
				request: toSaveSubjectRequest(values),
			});
			onOpenChange(false);
		} catch (error) {
			if (isApiError(error)) {
				if (error.status === 409) {
					form.setError('name', {
						type: 'server',
						message: SUBJECT_FORM_MESSAGES.duplicateNameError,
					});
					return;
				}
				const mapped = applyApiFormErrors(error, {
					setError: form.setError,
					setFocus: form.setFocus,
					knownFields: FORM_FIELDS,
				});
				if (mapped) return;
			}
			notify.error(error);
		}
	});

	return (
		<FormDialog
			open={open}
			onOpenChange={onOpenChange}
			title={
				editingSubject ? SUBJECT_FORM_MESSAGES.editTitle : SUBJECT_FORM_MESSAGES.createTitle
			}
			description={SUBJECT_FORM_MESSAGES.description}
			submitText={
				editingSubject ? SUBJECT_FORM_MESSAGES.editSubmit : SUBJECT_FORM_MESSAGES.createSubmit
			}
			isSubmitting={saveMutation.isPending}
			isDirty={form.formState.isDirty}
			onSubmit={handleSubmit}
		>
			<SubjectFormView
				control={form.control}
				curriculums={curriculums.data ?? []}
				grades={grades.data ?? []}
				onCurriculumChange={() => form.setValue('gradeId', 0, { shouldDirty: true })}
				isSubmitting={saveMutation.isPending}
			/>
		</FormDialog>
	);
}
