import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { APP_ROUTES } from '@/config/app-routes';
import { MemberPicker, useClassroomMembers, useClassroomGroups } from '@/features/classrooms';
import { useMyQuizzes } from '@/features/library';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { FormField } from '@/shared/forms/form-field';
import { Button } from '@/shared/ui/button';
import { FormDialog } from '@/shared/ui/form-dialog';
import { Input } from '@/shared/ui/input';
import { Textarea } from '@/shared/ui/textarea';
import { Checkbox } from '@/shared/ui/checkbox';
import { SearchBox } from '@/shared/ui/search-box';
import { Pagination } from '@/shared/ui/pagination';
import { LoadError } from '@/shared/ui/load-error';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import { schema, defaults, toInput } from '../configurations/assignment.schema';
import { useSaveAssignment } from '../hooks/assignments.queries';
import type { Assignment } from '../models/response/assignment.response';

function PublishedPicker({
	id,
	change,
}: {
	id: number;
	change: (id: number, quizTitle?: string) => void;
}) {
	const [search, setSearch] = useState('');
	const [page, setPage] = useState(1);
	const q = useMyQuizzes({ status: 'Published', page, pageSize: 8, search: search || undefined });
	const items =
		q.data?.items.filter((item) => item.publishedId && item.status === 'Published') ?? [];
	return (
		<fieldset className="space-y-2">
			<legend>{M.quiz}</legend>
			<SearchBox
				value={search}
				onChange={(v) => {
					setSearch(v);
					setPage(1);
					change(0);
				}}
				ariaLabel={M.quizSearch}
				placeholder={M.quizSearch}
			/>
			{q.isError ? (
				<LoadError mode="inline" onRetry={() => void q.refetch()} />
			) : (
				<>
					<SelectField
						required
						aria-label={M.quiz}
						value={id || ''}
						disabled={q.isFetching}
						onChange={(e) => {
							const nextId = Number(e);
							const chosen = items.find((item) => item.id === nextId);
							change(nextId, chosen?.title);
						}}
					>
						<SelectOption value="">{M.choose}</SelectOption>
						{items.map((item) => (
							<SelectOption key={item.id} value={item.id}>
								{item.title}
							</SelectOption>
						))}
					</SelectField>
					{!q.isFetching && !items.length && (
						<div className="space-y-2 border-t border-border-default pt-3 text-sm">
							<p className="font-medium text-text-primary">{M.emptyQuiz}</p>
							<p className="text-text-secondary">{M.emptyQuizHint}</p>
							<Button asChild variant="outline" size="sm">
								<Link to={APP_ROUTES.quizCreate}>{M.goToStudio}</Link>
							</Button>
						</div>
					)}
					<Pagination
						page={page}
						pageSize={8}
						totalCount={q.data?.totalCount ?? 0}
						onPageChange={(n) => {
							change(0);
							setPage(n);
						}}
					/>
				</>
			)}
		</fieldset>
	);
}
export function AssignmentForm({
	roomId,
	assignment: a,
	close,
}: {
	roomId: number;
	assignment?: Assignment;
	close: () => void;
}) {
	const [quizId, setQuiz] = useState(a?.quizId ?? 0);
	const save = useSaveAssignment(roomId, a?.id);
	const form = useForm({
		resolver: zodResolver(schema),
		mode: 'onChange',
		defaultValues: defaults(a),
	});
	const { control } = form;
	const [target, mode, group, ids] = useWatch({
		control,
		name: ['targetType', 'mode', 'targetGroupId', 'targetStudentIds'],
	});
	const groups = useClassroomGroups(roomId, target === 'Group');
	const members = useClassroomMembers(roomId, target === 'SelectedStudents');
	const active = members.data?.filter((m) => m.status === 'Active') ?? [];
	const selectedGroup = target === 'Group' ? groups.data?.find((g) => g.id === group) : undefined;
	const validTarget =
		target === 'WholeClass' ||
		(target === 'Group'
			? !groups.isError && groups.data?.some((g) => g.id === group)
			: !members.isError && ids.every((id) => active.some((m) => m.studentId === id)));
	const submit = form.handleSubmit((values) => {
		if (!quizId || !validTarget || save.isPending) return;
		save.mutate(
			{ quizId, input: toInput(values) },
			{
				onSuccess: close,
				onError: (error) => {
					const mapped = applyApiFormErrors(error, {
						setError: form.setError,
						setFocus: form.setFocus,
						knownFields: [
							'title',
							'instructions',
							'startAt',
							'dueAt',
							'maxAttempts',
							'targetGroupId',
							'targetStudentIds',
						],
					});
					if (mapped) save.reset();
				},
			},
		);
	});
	return (
		<FormDialog
			scrollBody
			size="lg"
			open
			title={a ? M.edit : M.create}
			description={M.pinned}
			submitText={a ? M.save : M.assign}
			isDirty={form.formState.isDirty || (!a && !!quizId)}
			onOpenChange={(o) => {
				if (!o) close();
			}}
			isSubmitting={save.isPending}
			submitDisabled={!quizId || !validTarget || !form.formState.isValid}
			onSubmit={submit}
		>
			<div className="min-w-0 space-y-4 p-1">
				{a ? (
					<p className="type-h3 wrap-anywhere">{a.quizTitle}</p>
				) : (
					<PublishedPicker
						id={quizId}
						change={(nextId, quizTitle) => {
							setQuiz(nextId);
							if (quizTitle && !form.getValues('title').trim()) {
								form.setValue('title', quizTitle, { shouldValidate: true });
							}
						}}
					/>
				)}
				<FormField control={control} name="title" label={M.name} required>
					{(field, p) => <Input {...field} {...p} maxLength={200} />}
				</FormField>
				<FormField control={control} name="instructions" label={M.instructions}>
					{(field, p) => <Textarea {...field} {...p} maxLength={2000} />}
				</FormField>
				<FormField control={control} name="targetType" label={M.target}>
					{(field, p) => (
						<SelectField {...field} {...p}>
							{Object.entries(M.targets).map(([k, v]) => (
								<SelectOption key={k} value={k}>
									{v}
								</SelectOption>
							))}
						</SelectField>
					)}
				</FormField>
				{target === 'Group' &&
					(groups.isError ? (
						<LoadError mode="inline" onRetry={() => void groups.refetch()} />
					) : (
						<FormField control={control} name="targetGroupId" label={M.group} required>
							{(field, p) => (
								<SelectField
									{...field}
									{...p}
									onChange={(e) => field.onChange(Number(e))}
								>
									<SelectOption value={0}>
										{groups.data?.length === 0 ? M.noGroups : M.chooseGroup}
									</SelectOption>
									{groups.data?.map((g) => (
										<SelectOption key={g.id} value={g.id}>
											{M.groupOption(g.name, g.studentIds.length)}
										</SelectOption>
									))}
								</SelectField>
							)}
						</FormField>
					))}
				{target === 'Group' && selectedGroup && selectedGroup.studentIds.length === 0 && (
					<p role="status" className="text-xs font-medium text-warning">
						{M.emptyGroupWarning}
					</p>
				)}
				{target === 'SelectedStudents' &&
					(members.isError ? (
						<LoadError mode="inline" onRetry={() => void members.refetch()} />
					) : (
						<FormField
							control={control}
							name="targetStudentIds"
							label={M.members}
							required
						>
							{(field) => (
								<MemberPicker
									members={active}
									disabled={save.isPending}
									ids={field.value}
									onChange={field.onChange}
									emptyMessage={M.noActiveStudents}
								/>
							)}
						</FormField>
					))}
				<FormField
					control={control}
					name="mode"
					label={M.mode}
					description={M.modeDescriptions[mode]}
				>
					{(field, p) => (
						<SelectField {...field} {...p}>
							{Object.entries(M.modes).map(([k, v]) => (
								<SelectOption key={k} value={k}>
									{v}
								</SelectOption>
							))}
						</SelectField>
					)}
				</FormField>
				<p className="border-t border-border-default pt-4 text-sm text-text-secondary">
					{M.local}
				</p>
				<div className="grid gap-4 sm:grid-cols-2">
					{(['startAt', 'dueAt'] as const).map((name) => (
						<FormField key={name} control={control} name={name} label={M[name]}>
							{(field, p) => (
								<Input
									{...field}
									{...p}
									type="datetime-local"
									step={1}
									onChange={(event) => {
										field.onChange(event);
										// The schema attaches the interval error to the deadline.
										if (name === 'startAt' && form.getValues('dueAt')) {
											void form.trigger('dueAt');
										}
									}}
								/>
							)}
						</FormField>
					))}
				</div>
				<FormField control={control} name="maxAttempts" label={M.maxAttempts}>
					{(field, p) => (
						<Input {...field} {...p} inputMode="numeric" placeholder={M.unlimited} />
					)}
				</FormField>
				{(
					['shuffleQuestions', 'shuffleAnswers', 'showCorrectAnswersAfterDue'] as const
				).map((name) =>
					name === 'showCorrectAnswersAfterDue' && mode !== 'Exam' ? null : (
						<Controller
							key={name}
							control={control}
							name={name}
							render={({ field }) => {
								const checkboxId = `assignment-${name}`;
								return (
									<div className="flex items-center gap-3 py-1">
										<Checkbox
											id={checkboxId}
											checked={field.value}
											onCheckedChange={(checked) =>
												field.onChange(Boolean(checked))
											}
										/>
										<label
											htmlFor={checkboxId}
											className="cursor-pointer text-sm text-text-primary"
										>
											{M[name]}
										</label>
									</div>
								);
							}}
						/>
					),
				)}
				{save.error && <p role="alert">{getApiErrorMessage(save.error)}</p>}
			</div>
		</FormDialog>
	);
}
