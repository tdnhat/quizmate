import { answerFieldIssues, isAdvancedField, isChoiceKeyError } from '../utils/validate-for-publish.utility';
import { publishErrorLabel } from '../configurations/publish-error-label';
import { IconButton } from '@/shared/ui/icon-button';
import { RowActions } from '@/shared/ui/row-actions';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { Copy, Pencil, Plus, Trash2 } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';
import { useMemo } from 'react';
import { type FieldArrayWithId, type UseFormReturn, useWatch } from 'react-hook-form';
import type { TopicResponse } from '@/features/curriculum';
import type { QuizStudioFormValues } from '../configurations/quiz-studio.schema';
import { type ServerPublishCheck, usePublishChecklist } from '../hooks/use-publish-checklist';
import { QuestionOutline } from '../views/question-outline.view';
import { QuestionEditorContainer } from './question-editor.container';

interface Props {
	overview: boolean;
	onToggleOverview: () => void;
	onDuplicate: (index: number) => void;
	form: UseFormReturn<QuizStudioFormValues>;
	fields: FieldArrayWithId<QuizStudioFormValues, 'questions'>[];
	serverCheck: ServerPublishCheck | undefined;
	suppressErrors?: boolean;
	active: number;
	topics: TopicResponse[];
	disabled: boolean;
	canRemove: boolean;
	onAdd: () => void;
	onSelect: (index: number) => void;
	onMove: (from: number, to: number) => void;
	onRemove: (index: number) => void;
}

/**
 * The question outline beside the active question's editor. It follows every keystroke to keep the outline
 * text and issue counts current; the editor is memoized, so it re-renders only when its own props change.
 */
export function StudioQuestionsContainer({
	overview,
	onToggleOverview,
	onDuplicate,
	form,
	fields,
	serverCheck,
	suppressErrors = false,
	active,
	topics,
	disabled,
	canRemove,
	onAdd,
	onSelect,
	onMove,
	onRemove,
}: Props) {
	const checklist = usePublishChecklist(form, serverCheck);
	const questions = useWatch({ control: form.control, name: 'questions' });

	const issueCounts = new Map<number, number>();
	if (!suppressErrors) {
		for (const { questionIndex } of checklist) {
			if (questionIndex != null)
				issueCounts.set(questionIndex, (issueCounts.get(questionIndex) ?? 0) + 1);
		}
	}
	const advancedErrors = useMemo(() => {
		if (suppressErrors) return undefined;
		const issues = checklist.filter((error) =>
			error.questionIndex === active && isAdvancedField(error.field),
		);
		return issues.length
			? Object.fromEntries(issues.map((error) => [error.field, publishErrorLabel(error.message)]))
			: undefined;
	}, [active, checklist, suppressErrors]);

	const promptError = suppressErrors ? undefined : checklist.find((issue) =>
		issue.questionIndex === active && issue.field === 'text',
	);
	const invalidKey = !suppressErrors && checklist.some((error) =>
		error.questionIndex === active && isChoiceKeyError(error, questions?.[active]),
	);

	const answerErrors = !suppressErrors && questions[active]
		? answerFieldIssues(questions[active], checklist.filter((error) => error.questionIndex === active))
		: [];

	const studioActions = useMemo(() => ({
		count: fields.length,
		move: onMove,
		duplicate: () => onDuplicate(active),
		remove: () => onRemove(active),
	}), [active, fields.length, onMove, onDuplicate, onRemove]);
	const total = questions.reduce((sum, question) => sum + (Number(question.points) || 0), 0);

	return (
		<section className="space-y-3">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<SegmentedControl
					label={M.studioMode}
					value={overview ? 'overview' : 'editor'}
					items={[
						{ value: 'editor', label: M.studioEditor },
						{ value: 'overview', label: M.studioOverview },
					]}
					onValueChange={(value) => {
						if ((value === 'overview') !== overview) onToggleOverview();
					}}
					itemClassName="min-h-11 px-2 font-semibold data-checked:bg-brand-subtle data-checked:text-brand-on-subtle data-checked:ring-brand-default"
				/>
				<div className="flex flex-wrap items-center gap-3 text-sm text-text-secondary">
					<span>{M.questionsSectionTitle} <strong className="text-text-primary">{fields.length}</strong></span>
					<span>{M.totalPoints} <strong className="text-text-primary">{total}</strong></span>
					{overview && (
						<Button type="button" variant="outline" className="min-h-11" disabled={disabled} onClick={onAdd}>
							<Plus aria-hidden="true" />{M.addQuestionButton}
						</Button>
					)}
				</div>
			</div>
			{overview ? (
				<ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
					{fields.map((field, index) => {
						const question = questions[index] ?? field;
						const issues = issueCounts.get(index);
						return (
							<li key={field.id} className="group relative min-w-0">
								<button type="button" disabled={disabled} onClick={() => onSelect(index)}
									aria-current={index === active ? 'step' : undefined}
									className="flex h-full min-h-44 w-full flex-col gap-4 rounded-lg border border-border-default bg-surface p-5 text-left transition-colors dark:border-border-subtle group-hover:border-brand-default aria-[current=step]:border-brand-default focus-visible:outline-2 focus-visible:outline-focus-ring aria-[current=step]:ring-2 aria-[current=step]:ring-brand-default">
									<span className="flex w-full items-center gap-3 pr-11 text-sm text-text-secondary lg:pr-24">
										<span className="rounded-control bg-brand-subtle px-2 py-1 font-semibold text-brand-on-subtle">{index + 1}</span>
										{M.questionTypeLabels[question.questionType]}
									</span>
									<span className="line-clamp-3 font-semibold wrap-anywhere text-text-primary">{question.text.trim() || M.untitled}</span>
									<span className="mt-auto flex w-full flex-wrap justify-between gap-2 text-sm text-text-secondary">
										<span>{M.fields.points} · {question.points}</span>
										{question.timeLimitSeconds != null && <span>{M.cardSeconds(question.timeLimitSeconds)}</span>}
										{issues && <span className="text-danger">{M.issues(issues)}</span>}
									</span>
								</button>
								<div className="absolute top-3 right-2 flex items-center transition-opacity lg:pointer-fine:opacity-0 lg:pointer-fine:group-hover:opacity-100 lg:pointer-fine:group-focus-within:opacity-100 lg:pointer-fine:has-[[aria-expanded=true]]:opacity-100">
									<div className="hidden lg:block">
										<IconButton type="button" label={M.editCard(index + 1)} disabled={disabled}
											onClick={() => onSelect(index)} className="size-11 md:size-11">
											<Pencil aria-hidden="true" />
										</IconButton>
									</div>
									<RowActions ariaLabel={M.cardActions(index + 1)} disabled={disabled} className="size-11 md:size-11"
										items={[
											{ key: 'duplicate', label: M.duplicateQuestion, icon: Copy, onSelect: () => onDuplicate(index) },
											{ key: 'remove', label: M.removeQuestionButton, icon: Trash2, tone: 'danger',
												disabled: !canRemove, onSelect: () => onRemove(index) },
										]}
									/>
								</div>
							</li>
						);
					})}
				</ol>
			) : (
				<div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[18rem_minmax(0,1fr)] xl:gap-6">
					<QuestionOutline
						items={fields.map((field, index) => ({
							id: field.id,
							text: questions?.[index]?.text ?? '',
							issues: issueCounts.get(index),
						}))}
						active={active}
						disabled={disabled}
						add={onAdd}
						select={onSelect}
						move={onMove}
					/>

					<div className="@container min-w-0 space-y-4">
						{fields.map((field, index) =>
							index !== active ? null : (
								<QuestionEditorContainer
									key={field.id + '-' + index}
									questionIndex={index}
									studioActions={studioActions}
									initiallyExpanded={false}
									advancedErrors={advancedErrors}
									promptError={promptError && publishErrorLabel(promptError.message)}
									answerErrors={answerErrors}
									invalidKey={invalidKey}
									form={form}
									topics={topics}
									disabled={disabled}
									canRemove={canRemove}
									onRemove={studioActions.remove}
								/>
							),
						)}
					</div>
				</div>
			)}
		</section>
	);
}
