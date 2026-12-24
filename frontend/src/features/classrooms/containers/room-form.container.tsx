import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { localize } from '@/lib/language';
import { zodResolver } from '@hookform/resolvers/zod';
import { SubjectPickerContainer, type SubjectResponse } from '@/features/curriculum';
import { getApiErrorMessage, isApiError } from '@/shared/api/api-error';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { FormField } from '@/shared/forms/form-field';
import { EDUCATION_STAGE_VALUES, type EducationStage } from '@/shared/types/enums';
import { FormDialog } from '@/shared/ui/form-dialog';
import { Input } from '@/shared/ui/input';
import { Textarea } from '@/shared/ui/textarea';
import { Checkbox } from '@/shared/ui/checkbox';
import type { Classroom } from '../models/response/classroom.response';
import { roomSchema, joinSchema } from '../configurations/classrooms.schema';
import { CLASSROOM_MESSAGES as M } from '../configurations/messages.const';
import { useJoinClassroom, useSaveClassroom } from '../hooks/classrooms.queries';

interface Props {
	close: () => void;
	done: (id: number) => void;
}
export function RoomForm({ room, close, done }: Props & { room?: Classroom }) {
	const save = useSaveClassroom(room?.id);
	const approvalId = useId();
	const approvalHintId = useId();
	const [linked, setLinked] = useState(!!room?.subjectId);
	const [subject, setSubject] = useState<SubjectResponse | null | undefined>(undefined);
	const subjectId = subject === undefined ? room?.subjectId : subject?.id;
	const form = useForm({
		resolver: zodResolver(roomSchema),
		mode: 'onChange',
		defaultValues: {
			name: room?.name ?? '',
			description: room?.description ?? '',
			educationStage: String(
				EDUCATION_STAGE_VALUES[room?.educationStage ?? 'UpperSecondary'],
			),
			requireApproval: room?.requireApproval ?? false,
		},
	});
	const submit = form.handleSubmit((values) => {
		if (linked && !subjectId) return;
		const unchanged =
			subject === undefined &&
			linked === !!room?.subjectId &&
			Number(values.educationStage) ===
				EDUCATION_STAGE_VALUES[room?.educationStage ?? 'UpperSecondary'];
		save.mutate(
			{
				...values,
				description: values.description || null,
				educationStage: Number(values.educationStage),
				subjectId: linked ? (subjectId ?? null) : null,
				gradeId: unchanged
					? (room?.gradeId ?? null)
					: linked
						? (subject?.gradeId ?? null)
						: null,
				curriculumId: unchanged
					? (room?.curriculumId ?? null)
					: linked
						? (subject?.curriculumId ?? null)
						: null,
			},
			{
				onSuccess: done,
				onError: (error) => {
					const mapped = applyApiFormErrors(error, {
						setError: form.setError,
						setFocus: form.setFocus,
						knownFields: ['name', 'description', 'educationStage', 'requireApproval'],
					});
					if (mapped) save.reset();
				},
			},
		);
	});
	return (
		<FormDialog
			open
			onOpenChange={(o) => {
				if (!o) close();
			}}
			title={room ? M.editRoom : M.newRoom}
			submitText={room ? M.save : M.createRoom}
			scrollBody
			className="max-sm:top-auto max-sm:bottom-0 max-sm:h-auto max-sm:max-h-[95dvh] max-sm:translate-y-0 max-sm:rounded-t-container max-sm:pb-[max(1rem,env(safe-area-inset-bottom))] max-md:[&_[data-slot=dialog-footer]]:grid max-md:[&_[data-slot=dialog-footer]]:grid-cols-2"
			isDirty={form.formState.isDirty || subject !== undefined}
			submitDisabled={!form.formState.isValid || (linked && !subjectId)}
			isSubmitting={save.isPending}
			onSubmit={submit}
		>
			<fieldset disabled={save.isPending} className="min-w-0 space-y-4 p-1">
				<FormField control={form.control} name="name" label={M.roomName} required>
					{(field, props) => (
						<Input
							{...field}
							{...props}
							maxLength={150}
							placeholder={localize('e.g. Math 10A1', 'VD: Toán 10A1')}
						/>
					)}
				</FormField>
				<FormField control={form.control} name="description" label={M.description}>
					{(field, props) => (
						<Textarea
							{...field}
							{...props}
							rows={2}
							maxLength={1000}
							placeholder={localize(
								'Short note about the class, schedule, or rules',
								'Ghi chú ngắn về lớp học, lịch học hoặc yêu cầu',
							)}
						/>
					)}
				</FormField>
				<FormField
					control={form.control}
					name="educationStage"
					label={M.stage}
					description={linked && !subject ? M.stageFromSubject : undefined}
				>
					{(field, props) => (
						<SelectField {...field} {...props} disabled={linked}>
							{M.stages.map((stage, i) => (
								<SelectOption key={stage} value={i}>
									{stage}
								</SelectOption>
							))}
						</SelectField>
					)}
				</FormField>
				<div className="flex flex-wrap gap-2">
					<Checkbox
						id="link-subject"
						aria-label={M.specific}
						checked={linked}
						onCheckedChange={(value) => {
							setLinked(value);
							setSubject(null);
						}}
					/>
					<label htmlFor="link-subject">{M.specific}</label>
				</div>
				{linked && (
					<SubjectPickerContainer
						idPrefix="room"
						disabled={save.isPending}
						subjectId={subjectId}
						initialCurriculumId={subject === undefined ? room?.curriculumId : null}
						initialGradeId={subject === undefined ? room?.gradeId : null}
						savedSubjectName={room?.subjectName ?? undefined}
						onSubjectChange={(s) => {
							setSubject(s);
							if (s)
								form.setValue(
									'educationStage',
									String(
										EDUCATION_STAGE_VALUES[s.educationStage as EducationStage],
									),
									{ shouldValidate: true, shouldDirty: true },
								);
						}}
					/>
				)}
				<Controller
					control={form.control}
					name="requireApproval"
					render={({ field, fieldState }) => (
						<div className="space-y-1.5">
							<label
								htmlFor={approvalId}
								className="flex cursor-pointer items-start gap-3 rounded-control border border-border-control bg-surface-subtle p-3.5"
							>
								<Checkbox
									id={approvalId}
									aria-label={M.approval}
									aria-describedby={approvalHintId}
									aria-invalid={!!fieldState.error}
									className="mt-0.5 shrink-0"
									checked={field.value}
									onCheckedChange={field.onChange}
								/>
								<span className="min-w-0 space-y-0.5">
									<span className="block text-sm font-medium text-text-primary">
										{M.approval}
									</span>
									<span
										id={approvalHintId}
										className="block text-xs text-text-secondary"
									>
										{localize(
											'New students will stay pending until you approve them.',
											'Học sinh mới sẽ ở trạng thái chờ duyệt cho đến khi bạn chấp thuận.',
										)}
									</span>
								</span>
							</label>
							{fieldState.error?.message && (
								<p data-field-error="" className="text-xs font-medium text-danger">
									{fieldState.error.message}
								</p>
							)}
						</div>
					)}
				/>
			</fieldset>
			{save.error && <p role="alert">{getApiErrorMessage(save.error)}</p>}
		</FormDialog>
	);
}

export function JoinForm({ close, done, pending }: Props & { pending: () => void }) {
	const join = useJoinClassroom();
	const form = useForm({
		resolver: zodResolver(joinSchema),
		mode: 'onChange',
		defaultValues: { joinCode: '' },
	});
	return (
		<FormDialog
			open
			title={M.join}
			description={M.joinHelp}
			submitText={M.join}
			onOpenChange={(o) => {
				if (!o) close();
			}}
			isSubmitting={join.isPending}
			submitDisabled={!form.formState.isValid}
			onSubmit={form.handleSubmit(({ joinCode }) =>
				join.mutate(joinCode, {
					onSuccess: (r) => (r.status === 'Pending' ? pending() : done(r.classroomId)),
				}),
			)}
		>
			<FormField
				control={form.control}
				name="joinCode"
				label={M.code}
				description={M.codeHint}
				required
			>
				{(field, props) => (
					<Input
						{...field}
						{...props}
						maxLength={12}
						className="font-mono tracking-widest"
						autoComplete="off"
						disabled={join.isPending}
					/>
				)}
			</FormField>
			{join.error && <p role="alert">{joinErrorMessage(join.error)}</p>}
		</FormDialog>
	);
}

function joinErrorMessage(error: unknown) {
	const message = getApiErrorMessage(error);
	if (isApiError(error)) {
		if (error.status === 404) return M.joinNotFound;
		if (error.status === 409) {
			if (message === 'You are already a member of this classroom.') return M.alreadyJoined;
			if (message === 'Your request to join this classroom is already pending approval.')
				return M.pendingJoin;
		}
	}
	return message;
}
