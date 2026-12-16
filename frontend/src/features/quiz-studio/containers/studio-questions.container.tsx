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
	active: number;
	topics: TopicResponse[];
	disabled: boolean;
	canRemove: boolean;
	header: React.ReactNode;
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
	active,
	topics,
	disabled,
	canRemove,
	header,
	onSelect,
	onMove,
	onRemove,
}: Props) {
	const checklist = usePublishChecklist(form, serverCheck);
	const questions = useWatch({ control: form.control, name: 'questions' });

	const issueCounts = new Map<number, number>();
	for (const { questionIndex } of checklist) {
		if (questionIndex != null)
			issueCounts.set(questionIndex, (issueCounts.get(questionIndex) ?? 0) + 1);
	}
	// Join the messages so the editor gets the same array until the errors themselves change.
	const answerErrorText = checklist
		.filter((error) => error.questionIndex === active && error.field === 'answers')
		.map((error) => publishErrorLabel(error.message))
		.join('\n');
	const answerErrors = useMemo(
		() => (answerErrorText ? answerErrorText.split('\n') : []),
		[answerErrorText],
	);

	return (
		<div className="grid min-w-0 items-start gap-4 lg:grid-cols-[200px_minmax(0,1fr)] xl:gap-6">
			<QuestionOutline
				items={fields.map((field, index) => ({
					id: field.id,
					text: questions?.[index]?.text ?? '',
					issues: issueCounts.get(index),
				}))}
				active={active}
				disabled={disabled}
				select={onSelect}
				move={onMove}
			/>

			<div className="@container min-w-0 space-y-4">
				{header}
				{fields.map((field, index) =>
					index !== active ? null : (
						<QuestionEditorContainer
							key={field.id + '-' + index}
							questionIndex={index}
							answerErrors={answerErrors}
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
