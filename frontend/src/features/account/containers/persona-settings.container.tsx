import { useUnsavedChanges } from '@/shared/hooks/use-unsaved-changes';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCurriculumOptions } from '@/features/curriculum';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { hasRole } from '@/shared/auth/permissions';
import type { SessionUser } from '@/shared/auth/session.queries';
import { FormField } from '@/shared/forms/form-field';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { EDUCATION_STAGE_VALUES, PERSONA_VALUES, type EducationStage } from '@/shared/types/enums';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { studentSchema, teacherSchema } from '../configurations/account.schemas';
import { PERSONA_MESSAGES as M } from '../configurations/messages.const';
import {
	useActivatePersonaMutation,
	useDefaultPersonaMutation,
	useStudentProfileMutation,
	useTeacherProfileMutation,
} from '../hooks/account.queries';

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
					<CardContent className="space-y-3">
						{(['Student', 'Teacher', 'Parent'] as const).map((role) => {
							const active = hasRole(user, role);
							const action = active ? M.makeDefault : M.activate;
							return (
								<div
									key={role}
									className="flex flex-wrap items-center justify-between gap-2"
								>
									<span>{role}</span>
									{role === user.defaultPersona ? (
										<span className="text-sm text-text-secondary">
											{M.active}
										</span>
									) : (
										<Button
											type="button"
											variant="outline"
											disabled={busy}
											aria-label={action + ' ' + role}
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
			learningGoal: current?.learningGoal ?? '',
		},
	});
	const curriculumId = form.watch('curriculumId');
	const stage = form.watch('educationStage');
	const gradeId = form.watch('gradeId');
	const {
		curriculums: curricula,
		grades,
		options,
		missingGrade,
		missingCurriculum,
	} = useCurriculumOptions(
		Number(curriculumId) || undefined,
		Number(gradeId) || undefined,
		stage,
	);
	const failed = curricula.isError ? curricula : grades.isError ? grades : null;
	useUnsavedChanges(form.formState.isDirty || save.isPending);
	const submit = form.handleSubmit((values) =>
		save.mutate(
			{
				educationStage: values.educationStage
					? EDUCATION_STAGE_VALUES[values.educationStage]
					: null,
				curriculumId: Number(values.curriculumId) || null,
				gradeId: Number(values.gradeId) || null,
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
							'learningGoal',
						],
					});
					if (mapped) save.reset();
				},
			},
		),
	);
	return (
		<Card>
			<CardHeader>
				<CardTitle role="heading" aria-level={2}>
					{M.student}
				</CardTitle>
			</CardHeader>
			<CardContent>
				<form onSubmit={submit}>
					<fieldset disabled={save.isPending} className="space-y-4">
						<div className="grid gap-4 md:grid-cols-3">
							<FormField control={form.control} name="educationStage" label={M.stage}>
								{(field, props) => (
									<SelectField
										{...field}
										{...props}
										onChange={(e) => {
											field.onChange(e);
											form.setValue('gradeId', '', { shouldDirty: true });
										}}
									>
										<SelectOption value="">{M.none}</SelectOption>
										{Object.entries(M.stages).map(([k, v]) => (
											<SelectOption key={k} value={k}>
												{v}
											</SelectOption>
										))}
									</SelectField>
								)}
							</FormField>
							<FormField
								control={form.control}
								name="curriculumId"
								label={M.curriculum}
							>
								{(field, props) => (
									<SelectField
										{...field}
										{...props}
										disabled={curricula.isPending}
										onChange={(e) => {
											field.onChange(e);
											form.setValue('gradeId', '', { shouldDirty: true });
										}}
									>
										<SelectOption value="">{M.none}</SelectOption>
										{missingCurriculum && (
											<SelectOption disabled value={curriculumId}>
												{M.unavailable(curriculumId)}
											</SelectOption>
										)}
										{curricula.data?.map((c) => (
											<SelectOption
												key={c.id}
												value={c.id}
												disabled={!c.isActive}
											>
												{c.name}
											</SelectOption>
										))}
									</SelectField>
								)}
							</FormField>
							<FormField control={form.control} name="gradeId" label={M.grade}>
								{(field, props) => (
									<SelectField
										{...field}
										{...props}
										disabled={
											!curriculumId || missingCurriculum || grades.isPending
										}
									>
										<SelectOption value="">{M.none}</SelectOption>
										{missingGrade && (
											<SelectOption disabled value={gradeId}>
												{M.unavailable(gradeId)}
											</SelectOption>
										)}
										{options.map((g) => (
											<SelectOption
												key={g.id}
												value={g.id}
												disabled={!g.isActive}
											>
												{g.name}
											</SelectOption>
										))}
									</SelectField>
								)}
							</FormField>
						</div>
						{failed && (
							<div role="alert">
								{M.loadError}{' '}
								<Button
									type="button"
									variant="outline"
									onClick={() => void failed.refetch()}
								>
									{M.retry}
								</Button>
							</div>
						)}
						<FormField
							control={form.control}
							name="learningGoal"
							label={M.learningGoal}
						>
							{(field, props) => <Input {...field} {...props} maxLength={250} />}
						</FormField>
						{save.error && <p role="alert">{getApiErrorMessage(save.error)}</p>}
						<Button
							type="submit"
							disabled={
								!form.formState.isDirty || !form.formState.isValid || save.isPending
							}
						>
							{save.isPending ? M.saving : M.save}
						</Button>
					</fieldset>
				</form>
			</CardContent>
		</Card>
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
					const mapped = applyApiFormErrors(error, { setError: form.setError, setFocus: form.setFocus, knownFields: fields });
					if (mapped) save.reset();
				},
			},
		),
	);
	return (
		<Card>
			<CardHeader>
				<CardTitle role="heading" aria-level={2}>
					{M.teacher}
				</CardTitle>
			</CardHeader>
			<CardContent>
				<form onSubmit={submit}>
					<fieldset disabled={save.isPending} className="space-y-4">
						{fields.map((name) => (
							<FormField
								key={name}
								control={form.control}
								name={name}
								label={M[name]}
							>
								{(field, props) => (
									<Input
										{...field}
										{...props}
										maxLength={name === 'bio' ? 1000 : 200}
									/>
								)}
							</FormField>
						))}
						{save.error && <p role="alert">{getApiErrorMessage(save.error)}</p>}
						<Button
							type="submit"
							disabled={
								!form.formState.isDirty || !form.formState.isValid || save.isPending
							}
						>
							{save.isPending ? M.saving : M.save}
						</Button>
					</fieldset>
				</form>
			</CardContent>
		</Card>
	);
}
