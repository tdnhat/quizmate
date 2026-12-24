import { act, renderHook } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { describe, expect, it } from 'vitest';
import { QUIZ_STUDIO_MESSAGES } from '../configurations/messages.const';
import type { QuizStudioFormValues } from '../configurations/quiz-studio.schema';
import { createEmptyQuestion, toFormValues } from '../mappers/quiz-studio-form.mapper';
import {
	formSignature,
	type ServerPublishCheck,
	usePublishChecklist,
} from './use-publish-checklist';

function setup(serverCheck?: (values: QuizStudioFormValues) => ServerPublishCheck) {
	return renderHook(() => {
		const form = useForm<QuizStudioFormValues>({
			defaultValues: {
				...toFormValues(),
				title: 'Ready quiz',
				subjectId: 3,
				questions: [createEmptyQuestion()],
			},
		});
		const check = serverCheck?.(form.getValues());
		return { form, checklist: usePublishChecklist(form, check) };
	});
}

describe('usePublishChecklist', () => {
	it('merges the generic server answer error into the matching rule only for that question', () => {
		const { result } = setup((values) => ({
			signature: formSignature(values),
			errors: [{ questionIndex: 0, field: 'answers', message: 'An answer must have text.' }],
		}));
		act(() => result.current.form.setValue('questions', [createEmptyQuestion('Matching'), createEmptyQuestion()]));
		const answers = result.current.checklist.filter((e) => e.field === 'answers');
		expect(answers.filter((e) => e.questionIndex === 0)).toHaveLength(1);
		expect(answers).toContainEqual({ questionIndex: 1, field: 'answers', message: 'An answer must have text.' });
	});

	it('asks for a subject before publishing', () => {
		const { result } = setup();

		act(() => result.current.form.setValue('subjectId', 0));

		expect(result.current.checklist.map((error) => error.message)).toContain(
			QUIZ_STUDIO_MESSAGES.validation.subjectRequired,
		);
	});

	it('shows server errors only while the form matches the copy they were reported for', () => {
		let reported: ServerPublishCheck | undefined;
		const { result, rerender } = setup((values) => {
			reported ??= {
				signature: formSignature(values),
				errors: [
					{ questionIndex: null, field: 'subjectId', message: 'Subject is inactive.' },
				],
			};
			return reported;
		});
		expect(result.current.checklist.map((error) => error.message)).toContain(
			'Subject is inactive.',
		);

		act(() => result.current.form.setValue('title', 'Renamed quiz'));
		rerender();

		expect(result.current.checklist.map((error) => error.message)).not.toContain(
			'Subject is inactive.',
		);
	});
});
