import { localize } from '@/lib/language';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { subjectLabel } from '@/features/curriculum';
import { questionLabel } from '@/shared/question-labels';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import { useState, useEffect, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SubjectPickerContainer, useTopics } from '@/features/curriculum';
import {
	QuestionEditorContainer,
	answerFieldIssues,
	isChoiceKeyError,
	publishErrorFieldPath,
	publishErrorLabel,
	quizStudioSchema,
	toFormValues,
	toStudioQuestion,
	validateForPublish,
	type QuizStudioFormValues,
} from '@/features/quiz-studio';
import { getApiErrorMessage, isApiError } from '@/shared/api/api-error';
import { useSession } from '@/shared/auth/use-session';
import { isAdmin } from '@/shared/auth/permissions';
import { FormField } from '@/shared/forms/form-field';
import { FormDialog } from '@/shared/ui/form-dialog';
import { useUnsavedChanges } from '@/shared/hooks/use-unsaved-changes';
import { UnsavedChangesGuard } from '@/shared/ui/unsaved-changes-guard';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Checkbox } from '@/shared/ui/checkbox';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { M } from '../configurations/messages.const';
import { useBankMutations, useItem } from '../hooks/question-bank.queries';
import type { Item } from '../models/question-bank';
import { toBankInput } from '../mappers/item.mapper';

export function BankItem({
	studio,
	id,
	close,
	initialSubjectId,
}: {
	studio?: boolean;
	initialSubjectId?: number;
	id: number;
	close: () => void;
}) {
	const { user } = useSession();
	const q = useItem(id);
	const [mode, set] = useState<'details' | 'edit' | 'remove'>('details');
	const { remove } = useBankMutations();
	const item = q.isError ? undefined : q.data;
	const manage = item && (isAdmin(user) || item.ownerId === user?.id);
	if (!id || (manage && mode === 'edit'))
		return (
			<UnsavedChangesGuard>
				<Editor
					studio={studio}
					initialSubjectId={initialSubjectId}
					item={item}
					close={close}
				/>
			</UnsavedChangesGuard>
		);
	if (manage && mode === 'remove')
		return (
			<ConfirmDialog
				open
				title={M.remove}
				message={M.confirm}
				errorMessage={remove.error ? getApiErrorMessage(remove.error) : undefined}
				confirmText={M.remove}
				tone="danger"
				onOpenChange={(o) => {
					if (!o) set('details');
				}}
				onConfirm={async () => {
					await remove.mutateAsync(id);
					close();
				}}
			/>
		);
	return (
		<div className="space-y-4 break-words">
			{q.isError ? (
				<LoadError mode="inline" onRetry={() => void q.refetch()} />
			) : !item || q.isFetching ? (
				<Skeleton className="h-40" />
			) : (
				<>
					<div className="rounded-container border border-border-default bg-surface p-5 space-y-3">
						<span className="font-mono text-sm font-bold text-brand-strong">
							#QM-{item.id}
						</span>
						<p className="text-sm text-text-secondary">
							{[
								subjectLabel(item.subjectName),
								item.topicName,
								questionLabel(item.questionType),
								questionLabel(item.cognitiveLevel),
								item.contentFormat === 'PlainText' ? M.plain : M.markdown,
							]
								.filter(Boolean)
								.join(' · ')}
						</p>
						<QuestionContent question={item} />
						<QuestionMedia question={item} />
					</div>
					<h3 className="font-semibold">{M.answers}</h3>
					<ol className="grid list-inside list-decimal gap-3">
						{[...item.answers]
							.sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
							.map((a) => (
								<li
									key={a.id}
									className={
										a.isCorrect
											? 'rounded-control border border-success-default bg-success-subtle p-4 text-success-foreground'
											: 'rounded-control border border-border-control bg-surface p-4'
									}
								>
									{a.text}
									{a.matchText && ' → ' + a.matchText}
									{a.isCorrect && ' · ' + M.correct}
									{a.explanation && <p>{a.explanation}</p>}
								</li>
							))}
					</ol>
					<p>{item.explanation}</p>
					<p>{item.tags.join(', ')}</p>
					{manage && (
						<div className="flex flex-wrap gap-2">
							<Button onClick={() => set('edit')}>{M.edit}</Button>
							<Button variant="outline" onClick={() => set('remove')}>
								{M.remove}
							</Button>
						</div>
					)}
				</>
			)}
		</div>
	);
}
function Editor({
	studio,
	item,
	close,
	initialSubjectId,
}: {
	studio?: boolean;
	initialSubjectId?: number;
	item?: Item;
	close: () => void;
}) {
	const [original] = useState(item);
	const [error, setError] = useState('');
	const [missingAnswer, setMissingAnswer] = useState(false);
	const { save } = useBankMutations();
	const initial = toFormValues();
	const form = useForm<QuizStudioFormValues>({
		resolver: zodResolver(quizStudioSchema),
		defaultValues: {
			...initial,
			title: M.title,
			subjectId: original?.subjectId ?? initialSubjectId ?? 0,
			questions: original ? [toStudioQuestion(original)] : initial.questions,
			isPublic: original?.isPublic ?? false,
			tags: original?.tags ?? [],
		},
	});
	const markSaved = useUnsavedChanges(form.formState.isDirty || save.isPending);
	const { control } = form;
	const subjectId = useWatch({ control, name: 'subjectId' });
	const topics = useTopics(subjectId || undefined);
	const current = useWatch({ control, name: 'questions.0' });
	const liveIssues =
		form.formState.submitCount > 0
			? validateForPublish({ title: M.title, questions: [current] })
			: [];
	const answerErrors = answerFieldIssues(
		current,
		liveIssues.filter((issue) => !missingAnswer || !isChoiceKeyError(issue, current)),
	);
	const generalIssues = liveIssues.filter((issue) => issue.field !== 'answers');
	const submit = form.handleSubmit(
		(values) => {
			const issues = validateForPublish(values);
			if (issues.length) {
				const missingChoice = issues.some((issue) =>
					isChoiceKeyError(issue, values.questions[0]),
				);
				setMissingAnswer(missingChoice);
				setError('');
				if (!missingChoice) {
					const path = publishErrorFieldPath(issues[0], values);
					if (path)
						window.requestAnimationFrame(() =>
							form.setFocus(path as Parameters<typeof form.setFocus>[0]),
						);
				}
				return;
			}
			setError('');
			save.mutate(
				{ id: original?.id, input: toBankInput(values, original?.version) },
				{
					onSuccess: () => {
						markSaved();
						close();
					},
				},
			);
		},
		() => setError(M.saveError),
	);
	const saveAlert = useRef<HTMLParagraphElement>(null);
	useEffect(() => {
		if (save.error) saveAlert.current?.focus();
	}, [save.error]);
	const compact = useMediaQuery('(max-width: 63.999rem)');
	const phone = useMediaQuery('(max-width: 39.999rem)');
	return (
		<FormDialog
			headerSubmit
			backLabel={`← ${localize('Question bank', 'Ngân hàng câu hỏi')}`}
			className={
				(studio ? 'studio-workbench-overlay ' : '') +
				'h-dvh max-h-dvh w-full max-w-full rounded-none bg-background-default md:max-w-full sm:px-[max(1.5rem,calc((100vw-60rem)/2))]'
			}
			size="lg"
			open
			title={
				original ? (phone ? M.edit : localize('Edit question', 'Chỉnh sửa câu hỏi')) : M.new
			}
			scrollBody
			submitText={compact ? localize('Save', 'Lưu') : M.save}
			isDirty={form.formState.isDirty}
			isSubmitting={save.isPending}
			onOpenChange={(o) => {
				if (!o) {
					// FormDialog has already confirmed discarding the changes.
					markSaved();
					close();
				}
			}}
			onSubmit={submit}
		>
			{save.error && (
				<p
					role="alert"
					ref={saveAlert}
					tabIndex={-1}
					className="rounded-container border border-danger bg-danger-subtle p-4 text-danger-foreground"
				>
					{isApiError(save.error) && save.error.status === 409
						? M.stale
						: getApiErrorMessage(save.error)}
				</p>
			)}
			{error && (
				<p
					role="alert"
					className="mb-3 rounded-container border border-danger bg-danger-subtle p-4 text-sm text-danger-foreground"
				>
					{error}
				</p>
			)}
			{!error && generalIssues.length > 0 && (
				<p
					role="alert"
					className="mb-3 rounded-container border border-danger bg-danger-subtle p-4 text-sm text-danger-foreground"
				>
					{generalIssues.map((issue) => publishErrorLabel(issue.message)).join(' ')}
				</p>
			)}
			<div className="space-y-4 p-1">
				<div className="grid items-start gap-5 rounded-container border border-border-default bg-surface p-4 sm:p-6">
					<div className="min-w-0 space-y-4">
						<SubjectPickerContainer
							idPrefix="bank-edit"
							subjectId={subjectId}
							savedSubjectName={original?.subjectName}
							subjectError={form.formState.errors.subjectId?.message}
							onSubjectChange={(s) => {
								if (subjectId !== s?.id)
									form.setValue('questions.0.topicId', null, {
										shouldDirty: true,
									});
								form.setValue('subjectId', s?.id ?? 0, { shouldDirty: true });
							}}
						/>
						{topics.isError && (
							<LoadError mode="inline" onRetry={() => void topics.refetch()} />
						)}
						<QuestionEditorContainer
							questionIndex={0}
							initiallyExpanded={false}
							answerErrors={answerErrors}
							choiceError={missingAnswer ? M.chooseCorrect : undefined}
							onChoiceChange={() => setMissingAnswer(false)}
							form={form}
							topics={topics.data ?? []}
							disabled={save.isPending}
							canRemove={false}
							onRemove={() => {}}
						/>
						<FormField control={control} name="questions.0.imageUrl" label={M.image}>
							{(f, p) => <Input {...f} {...p} value={f.value ?? ''} type="url" />}
						</FormField>
						<FormField
							control={control}
							name="questions.0.contentFormat"
							label={M.format}
						>
							{(f, p) => (
								<SelectField {...f} {...p}>
									<SelectOption value="PlainText">{M.plain}</SelectOption>
									<SelectOption value="MarkdownLatex">{M.markdown}</SelectOption>
								</SelectField>
							)}
						</FormField>
					</div>
					<aside className="min-w-0 grid gap-4 sm:grid-cols-2">
						<FormField control={control} name="tags" label={M.tags}>
							{(f, p) => (
								<Input
									{...p}
									defaultValue={f.value.join(', ')}
									onChange={(e) =>
										f.onChange(
											e.target.value
												.split(',')
												.map((t) => t.trim())
												.filter(Boolean),
										)
									}
								/>
							)}
						</FormField>
						<FormField control={control} name="isPublic" label={M.visible}>
							{(f, p) => (
								<Checkbox {...p} checked={f.value} onCheckedChange={f.onChange} />
							)}
						</FormField>
					</aside>
				</div>
			</div>
		</FormDialog>
	);
}
