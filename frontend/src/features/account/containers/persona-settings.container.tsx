import { localize, roleLabel } from '@/lib/language';
import { useUnsavedChanges } from '@/shared/hooks/use-unsaved-changes';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCurriculumOptions } from '@/features/curriculum';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { hasRole } from '@/shared/auth/permissions';
import type { SessionUser } from '@/shared/auth/session.queries';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { EDUCATION_STAGE_VALUES, PERSONA_VALUES, type EducationStage } from '@/shared/types/enums';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { studentSchema, teacherSchema } from '../configurations/account.schemas';
import { PERSONA_MESSAGES as M } from '../configurations/messages.const';
import {
	useActivatePersonaMutation,
	useDefaultPersonaMutation,
	useStudentProfileMutation,
	useTeacherProfileMutation,
} from '../hooks/account.queries';
import { StudentSettingsView } from '../views/student-settings.view';
import { TeacherSettingsView } from '../views/teacher-settings.view';

export function PersonaSettings({ user }: { user: SessionUser }) {
	const activate = useActivatePersonaMutation();
	const change = useDefaultPersonaMutation();
	const busy = activate.isPending || change.isPending;
	const error = activate.error ?? change.error;
	return (
		<>
			{!user.isManagedChild && (
				<Card>
					<CardHeader>
						<CardTitle role="heading" aria-level={2}>
							{M.roles}
						</CardTitle>
					</CardHeader>
					<CardContent className="grid gap-3 sm:grid-cols-3">
						{(['Student', 'Teacher', 'Parent'] as const).map((role) => {
							const active = hasRole(user, role);
							const isDefault = role === user.defaultPersona;
							const action = active ? M.makeDefault : M.activate;
							return (
								<div
									key={role}
									className={
										'flex flex-col justify-between gap-3 rounded-control border p-3 type-small font-semibold ' +
										(isDefault
											? 'border-brand-strong bg-brand-subtle/40'
											: active
												? 'border-border-default bg-surface-subtle'
												: 'border-dashed border-border-control bg-surface-subtle/60')
									}
								>
									<div className="flex flex-wrap items-center justify-between gap-2">
										<span>{roleLabel(role)}</span>
										{isDefault ? (
											<span className="rounded-full bg-brand-strong px-2 py-0.5 type-caption text-white">
												{M.active}
											</span>
										) : active ? (
											<span className="rounded-full bg-success-subtle px-2 py-0.5 type-caption text-success-foreground">
												{localize('Activated', 'Đã kích hoạt')}
											</span>
										) : (
											<span className="rounded-full bg-surface-muted px-2 py-0.5 type-caption text-text-muted">
												{localize('Not enabled', 'Chưa bật')}
											</span>
										)}
									</div>
									{!isDefault && (
										<Button
											type="button"
											size="sm"
											variant="outline"
											className="self-start"
											disabled={busy}
											aria-label={action + ' ' + roleLabel(role)}
											onClick={() => {
												activate.reset();
												change.reset();
												(active ? change : activate).mutate(
													PERSONA_VALUES[role],
												);
											}}
										>
											{action}
										</Button>
									)}
								</div>
							);
						})}
						{error && <p role="alert">{getApiErrorMessage(error)}</p>}
					</CardContent>
				</Card>
			)}
			{hasRole(user, 'Student') && <StudentSettings user={user} />}
			{hasRole(user, 'Teacher') && !user.isManagedChild && <TeacherSettings user={user} />}
		</>
	);
}

function StudentSettings({ user }: { user: SessionUser }) {
	const current = user.studentProfile;
	const save = useStudentProfileMutation();
	const form = useForm({
		resolver: zodResolver(studentSchema),
		mode: 'onChange',
		defaultValues: {
			educationStage: current?.educationStage ?? ('' as EducationStage | ''),
			curriculumId: current?.curriculumId?.toString() ?? '',
			gradeId: current?.gradeId?.toString() ?? '',
			favoriteSubjectIds: current?.favoriteSubjectIds ?? [],
			learningGoal: current?.learningGoal ?? '',
		},
	});
	const curriculumId = form.watch('curriculumId');
	const stage = form.watch('educationStage');
	const gradeId = form.watch('gradeId');
	const curriculum = useCurriculumOptions(
		Number(curriculumId) || undefined,
		Number(gradeId) || undefined,
		stage,
	);
	useUnsavedChanges(form.formState.isDirty || save.isPending);
	const submit = form.handleSubmit((values) =>
		save.mutate(
			{
				educationStage: values.educationStage
					? EDUCATION_STAGE_VALUES[values.educationStage]
					: null,
				curriculumId: Number(values.curriculumId) || curriculum.curriculumId,
				gradeId: Number(values.gradeId) || null,
				favoriteSubjectIds: values.favoriteSubjectIds,
				learningGoal: values.learningGoal.trim() || null,
			},
			{
				onSuccess: () => form.reset(values),
				onError: (error) => {
					const mapped = applyApiFormErrors(error, {
						setError: form.setError,
						setFocus: form.setFocus,
						knownFields: [
							'educationStage',
							'curriculumId',
							'gradeId',
							'favoriteSubjectIds',
							'learningGoal',
						],
					});
					if (mapped) save.reset();
				},
			},
		),
	);
	return (
		<StudentSettingsView
			form={form}
			submit={submit}
			isSaving={save.isPending}
			error={save.error ? getApiErrorMessage(save.error) : undefined}
			curriculum={curriculum}
		/>
	);
}

function TeacherSettings({ user }: { user: SessionUser }) {
	const current = user.teacherProfile;
	const save = useTeacherProfileMutation();
	const form = useForm({
		resolver: zodResolver(teacherSchema),
		mode: 'onChange',
		defaultValues: {
			bio: current?.bio ?? '',
			specialization: current?.specialization ?? '',
			organizationName: current?.organizationName ?? '',
		},
	});
	const fields = ['organizationName', 'specialization', 'bio'] as const;
	useUnsavedChanges(form.formState.isDirty || save.isPending);
	const submit = form.handleSubmit((values) =>
		save.mutate(
			{
				bio: values.bio.trim() || null,
				specialization: values.specialization.trim() || null,
				organizationName: values.organizationName.trim() || null,
			},
			{
				onSuccess: () => form.reset(values),
				onError: (error) => {
					const mapped = applyApiFormErrors(error, {
						setError: form.setError,
						setFocus: form.setFocus,
						knownFields: fields,
					});
					if (mapped) save.reset();
				},
			},
		),
	);
	return (
		<TeacherSettingsView
			form={form}
			submit={submit}
			isSaving={save.isPending}
			error={save.error ? getApiErrorMessage(save.error) : undefined}
			fields={fields}
		/>
	);
}
