import { describe, expect, it, vi } from 'vitest';
import { reconcileDraftIds } from '../utils/reconcile-draft-ids.utility';
import { validateForPublish } from '../utils/validate-for-publish.utility';
import {
	createEmptyAnswer, createEmptyQuestion, prepareDraftSave, toFormValues, toSaveDraftRequest,
	toStudioQuestion,
} from './quiz-studio-form.mapper';
import { toStudioPreview } from './studio-preview.mapper';

const types = ['SingleChoice', 'MultipleChoice', 'TrueFalse', 'FillInTheBlank', 'Matching', 'Ordering'] as const;

function draft(type: typeof types[number]) {
	const question = createEmptyQuestion(type);
	question.text = 'Prompt';
	question.imageUrl = 'https://example.org/image.jpg';
	question.audioUrl = 'https://example.org/audio.mp3';
	question.timeLimitSeconds = 30;
	question.explanation = 'Private question note';
	question.gradingConfig = JSON.stringify({ custom: 7, CaseSensitive: true });
	question.caseSensitive = true;
	question.allowPartialCredit = true;
	question.answers = ['True', 'False'].map((text, i) => createEmptyAnswer({
		text: type === 'FillInTheBlank' ? 'Secret ' + i : text,
		isCorrect: type === 'MultipleChoice' || type === 'FillInTheBlank' || i === 0,
		matchText: type === 'Matching' ? 'Right ' + i : '',
		explanation: 'Private answer note ' + i,
	}));
	if (type === 'FillInTheBlank') question.answers.splice(1, 0, createEmptyAnswer());
	return { ...toFormValues(), title: 'Quiz', subjectId: 1, questions: [question] };
}

describe('Studio preview and draft boundaries', () => {
	it.each(types)('projects only visible %s fields without modifying the draft', (type) => {
		const values = draft(type);
		const original = structuredClone(values);
		const random = vi.spyOn(Math, 'random').mockReturnValue(0);
		try {
			const snapshot = toStudioPreview(values);
			expect(values).toEqual(original);
			expect(snapshot).toEqual({
				title: 'Quiz',
				questions: [{
					id: 1, questionType: type, text: 'Prompt', contentFormat: 'MarkdownLatex',
					imageUrl: values.questions[0].imageUrl, audioUrl: values.questions[0].audioUrl,
					answers: type === 'FillInTheBlank' ? [] : [
						{ id: 1, text: type === 'Ordering' ? 'False' : 'True' },
						{ id: 2, text: type === 'Ordering' ? 'True' : 'False' },
					],
					matchOptions: type === 'Matching' ? ['Right 1', 'Right 0'] : [],
				}],
			});
			snapshot.questions[0].answers.reverse();
			snapshot.questions[0].matchOptions.length = 0;
			expect(values).toEqual(original);
		} finally {
			random.mockRestore();
		}
	});

	it.each(types)('preserves %s IDs, metadata and grading through a simulated save, edit and reopen', (type) => {
		const values = draft(type);
		expect(validateForPublish(values)).toEqual([]);
		const { sourceIndices } = prepareDraftSave(values);
		const questions = reconcileDraftIds(values.questions, sourceIndices, [{ id: 31, answerIds: [71, 72] }]);
		if (!questions) throw new Error('Failed to reconcile fixture IDs');
		questions[0].text = 'Edited prompt';
		const saved = toSaveDraftRequest({ ...values, questions }).questions[0];
		expect(saved.answers.map((a) => a.id)).toEqual([71, 72]);
		expect(saved.answers.map((a) => a.explanation)).toEqual(['Private answer note 0', 'Private answer note 1']);
		expect(JSON.parse(saved.gradingConfig!)).toMatchObject({ custom: 7, CaseSensitive: true });
		const reopened = toStudioQuestion({
			...saved, id: saved.id!, text: saved.text!, topicId: saved.topicId ?? null,
			imageUrl: saved.imageUrl ?? null, audioUrl: saved.audioUrl ?? null,
			timeLimitSeconds: saved.timeLimitSeconds ?? null, explanation: saved.explanation ?? null,
			gradingConfig: saved.gradingConfig ?? null,
			answers: saved.answers.map((answer) => ({
				id: answer.id!, text: answer.text!, isCorrect: answer.isCorrect,
				matchText: answer.matchText ?? null, orderIndex: answer.orderIndex ?? null,
				explanation: answer.explanation ?? '',
			})),
		});
		const edited = { ...values, questions: [reopened] };
		expect(validateForPublish(edited)).toEqual([]);
		expect(toSaveDraftRequest(edited).questions[0]).toEqual(saved);
	});
});
