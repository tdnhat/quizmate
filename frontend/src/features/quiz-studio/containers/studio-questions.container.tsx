import type { ReactNode } from 'react';
import { localize } from '@/lib/language';
import {
	answerFieldIssues,
	isAdvancedField,
	isChoiceKeyError,
	publishErrorFieldPath,
} from '../utils/validate-for-publish.utility';
import { publishErrorLabel } from '../configurations/publish-error-label';
import { useMemo, useState } from 'react';
import { type FieldArrayWithId, type UseFormReturn, useWatch } from 'react-hook-form';
import type { TopicResponse } from '@/features/curriculum';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';
import type {
	QuizStudioFormValues,
	StudioQuestionValues,
} from '../configurations/quiz-studio.schema';
import { type ServerPublishCheck, usePublishChecklist } from '../hooks/use-publish-checklist';
import { QuestionOutline } from '../views/question-outline.view';
import { StudioLivePreviewView } from '../views/studio-live-preview.view';
import { StudioOverviewMatrixView } from '../views/studio-overview-matrix.view';
import { QuestionEditorContainer } from './question-editor.container';

type StudioQuestionType = StudioQuestionValues['questionType'];

interface Props {
	copilot?: ReactNode;
	overview: boolean;
	onToggleOverview: () => void;
	onDuplicate: (index: number) => void;
	quizTitle?: string;
	timeMinutes?: number | null;
	passingScore?: number;
	difficultyLabel?: string;
	subjectName?: string | null;
	onOpenCommand?: () => void;
	onOpenSettings?: () => void;
	form: UseFormReturn<QuizStudioFormValues>;
	fields: FieldArrayWithId<QuizStudioFormValues, 'questions'>[];
	serverCheck: ServerPublishCheck | undefined;
	suppressErrors?: boolean;
	validationPath?: string;
	onValidateKey: () => void;
	active: number;
	topics: TopicResponse[];
	disabled: boolean;
	canRemove: boolean;
	onCheck: () => void;
	onAdd: (sectionName?: string) => void;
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
	quizTitle = '',
	timeMinutes = null,
	passingScore = 70,
	difficultyLabel,
	subjectName,
	onOpenCommand,
	onOpenSettings,
	copilot,
	form,
	fields,
	serverCheck,
	suppressErrors = false,
	validationPath,
	onValidateKey,
	active,
	topics,
	disabled,
	canRemove,
	onCheck,
	onAdd,
	onSelect,
	onMove,
	onRemove,
}: Props) {
	const allIssues = usePublishChecklist(
		form,
		serverCheck,
		!suppressErrors || Boolean(validationPath?.startsWith('questions.')),
	);
	const inlineIssue = useMemo(() => {
		if (!validationPath?.startsWith(`questions.${active}.`)) return;
		const values = form.getValues();
		const question = values.questions[active];
		if (!question) return;
		for (const issue of allIssues) {
			if (issue.questionIndex !== active) continue;
			// A single missing-answer rule can cover several rows. Keep duplicates linked.
			if (issue.field === 'answers') {
				const targets = answerFieldIssues(question, [issue])[0]?.targets;
				if (targets?.length) {
					const field = targets.find(
						(path) => `questions.${active}.${path}` === validationPath,
					);
					if (field)
						return issue.message.startsWith('Two answers say')
							? issue
							: { ...issue, field };
					continue;
				}
			}
			if (publishErrorFieldPath(issue, values) === validationPath) return issue;
		}
	}, [active, allIssues, form, validationPath]);
	const estimates = useWatch({ control: form.control, name: 'examSettings' });
	const questions = useWatch({ control: form.control, name: 'questions' });

	const issueCounts = new Map<number, number>();
	if (!suppressErrors) {
		for (const { questionIndex } of allIssues) {
			if (questionIndex != null)
				issueCounts.set(questionIndex, (issueCounts.get(questionIndex) ?? 0) + 1);
		}
	}
	const advancedErrors =
		inlineIssue && isAdvancedField(inlineIssue.field)
			? { [inlineIssue.field]: publishErrorLabel(inlineIssue.message) }
			: undefined;
	const promptError = inlineIssue?.field === 'text' ? inlineIssue : undefined;
	const invalidKey = Boolean(inlineIssue && isChoiceKeyError(inlineIssue, questions?.[active]));
	const answerErrors =
		inlineIssue && questions[active] ? answerFieldIssues(questions[active], [inlineIssue]) : [];

	const studioActions = useMemo(
		() => ({
			count: fields.length,
			move: onMove,
			duplicate: () => onDuplicate(active),
			remove: () => onRemove(active),
		}),
		[active, fields.length, onMove, onDuplicate, onRemove],
	);
	const [typeFilter, setTypeFilter] = useState<StudioQuestionType | null>(null);
	const usedTypeFilters = useMemo(() => {
		const counts = new Map<StudioQuestionType, number>();
		for (const q of questions) {
			counts.set(q.questionType, (counts.get(q.questionType) ?? 0) + 1);
		}
		return Array.from(counts.entries()).map(([value, count]) => ({
			value,
			label: M.questionTypeLabels[value],
			count,
		}));
	}, [questions]);

	return (
		<section className="flex min-h-0 flex-1 flex-col">
			{overview ? (
				<StudioOverviewMatrixView
					fields={fields}
					questions={questions}
					topics={topics}
					active={active}
					timeMinutes={timeMinutes}
					passingScore={passingScore}
					difficultyLabel={difficultyLabel}
					estimates={estimates}
					issueCounts={issueCounts}
					disabled={disabled}
					canRemove={canRemove}
					onSelect={onSelect}
					onCheck={onCheck}
					onOrder={(ordered) =>
						form.setValue('questions', ordered, {
							shouldDirty: true,
							shouldValidate: true,
						})
					}
					onAdd={onAdd}
					onDuplicate={onDuplicate}
					onRemove={onRemove}
					onGoEditor={onToggleOverview}
					onGoSettings={onOpenSettings ?? (() => undefined)}
				/>
			) : (
				<div className="studio-layout studio-author">
					<QuestionOutline
						items={fields.map((field, index) => {
							const q = questions?.[index];
							return {
								id: field.id,
								text: q?.outlineTitle?.trim() || q?.text || '',
								type: q?.questionType,
								typeLabel:
									q?.questionType === 'FillInTheBlank'
										? q.codeInput
											? 'Code'
											: localize('Short answer', 'Trả lời ngắn')
										: q?.questionType === 'MultipleChoice'
											? localize('Multiple answers', 'Nhiều đáp án')
											: q
												? M.questionTypeLabels[q.questionType]
												: undefined,
								points: q ? Number(q.points) || 0 : undefined,
								issues: issueCounts.get(index),
							};
						})}
						active={active}
						disabled={disabled}
						typeFilters={usedTypeFilters}
						typeFilter={typeFilter}
						onSelectTypeFilter={(next) =>
							setTypeFilter(next as StudioQuestionType | null)
						}
						onOpenCommand={onOpenCommand}
						add={() => onAdd()}
						select={onSelect}
						move={onMove}
					/>

					<div className="@container flex min-h-0 min-w-0 flex-col bg-[var(--studio-bg)]">
						{fields.map((field, index) =>
							index !== active ? null : (
								<QuestionEditorContainer
									copilotOpen={!!copilot}
									key={field.id + '-' + index}
									questionIndex={index}
									studioActions={studioActions}
									initiallyExpanded={false}
									advancedErrors={advancedErrors}
									promptError={
										promptError && publishErrorLabel(promptError.message)
									}
									answerErrors={answerErrors}
									invalidKey={invalidKey}
									onValidateKey={onValidateKey}
									form={form}
									topics={topics}
									subjectName={subjectName}
									difficultyLabel={difficultyLabel}
									disabled={disabled}
									canRemove={canRemove}
									onRemove={studioActions.remove}
								/>
							),
						)}
					</div>

					{copilot ?? (
						<StudioLivePreviewView
							quizTitle={quizTitle}
							timeMinutes={timeMinutes}
							questions={questions}
							active={active}
							onSelect={onSelect}
						/>
					)}
				</div>
			)}
		</section>
	);
}
