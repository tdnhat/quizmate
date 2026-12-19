import { answerFieldIssues, isAdvancedField, isChoiceKeyError } from '../utils/validate-for-publish.utility';
import { publishErrorLabel } from '../configurations/publish-error-label';
import { useMemo } from 'react';
import { type FieldArrayWithId, type UseFormReturn, useWatch } from 'react-hook-form';
import type { TopicResponse } from '@/features/curriculum';
import type { QuizStudioFormValues } from '../configurations/quiz-studio.schema';
import { type ServerPublishCheck, usePublishChecklist } from '../hooks/use-publish-checklist';
import { QuestionOutline } from '../views/question-outline.view';
import { QuestionEditorContainer } from './question-editor.container';

interface Props {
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
	onRemove: () => void;
}

/**
 * The question outline beside the active question's editor. It follows every keystroke to keep the outline
 * text and issue counts current; the editor is memoized, so it re-renders only when its own props change.
 */
export function StudioQuestionsContainer({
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

	const invalidKey = !suppressErrors && checklist.some((error) =>
		error.questionIndex === active && isChoiceKeyError(error, questions?.[active]),
	);

	const answerErrors = !suppressErrors && questions[active]
		? answerFieldIssues(questions[active], checklist.filter((error) => error.questionIndex === active))
		: [];

	return (
		<div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[240px_minmax(0,1fr)] xl:gap-6">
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
							initiallyExpanded={false}
							advancedErrors={advancedErrors}
							answerErrors={answerErrors}
							invalidKey={invalidKey}
							form={form}
							topics={topics}
							disabled={disabled}
							canRemove={canRemove}
							onRemove={onRemove}
						/>
					),
				)}
			</div>
		</div>
	);
}
