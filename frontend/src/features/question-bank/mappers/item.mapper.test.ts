import { describe, expect, it } from 'vitest';
import { toFormValues } from '@/features/quiz-studio';
import { toBankInput } from './item.mapper';
describe('bank item mapping', () => {
	it('keeps inactive fill variants inactive without sending local identity', () => {
		const values = toFormValues();
		const q = values.questions[0];
		q.questionType = 'FillInTheBlank';
		q.answers[0].text = 'accepted';
		q.answers[0].isCorrect = true;
		q.answers[1].text = 'inactive';
		const input = toBankInput(values);
		expect(input.answers.map((a) => a.isCorrect)).toEqual([true, false]);
		expect(JSON.stringify(input)).not.toContain('clientKey');
	});
	it('preserves partial grading settings, order, media and expected version', () => {
		const values = toFormValues();
		const question = values.questions[0];
		question.questionType = 'Ordering';
		question.allowPartialCredit = true;
		question.gradingConfig = JSON.stringify({ custom: true });
		question.audioUrl = 'https://example.org/audio.mp3';
		question.imageUrl = 'https://example.org/image.png';
		question.contentFormat = 'PlainText';
		const input = toBankInput(values, 7);
		expect(input).toMatchObject({
			questionType: 5,
			contentFormat: 0,
			expectedVersion: 7,
			audioUrl: question.audioUrl,
			imageUrl: question.imageUrl,
		});
		expect(JSON.parse(input.gradingConfig ?? '{}')).toMatchObject({
			custom: true,
			allowPartialCredit: true,
		});
		expect(input.answers.map((a) => a.orderIndex)).toEqual(question.answers.map((_, i) => i));
	});
});

it('keeps the existing Matching comparison rules in the bank request', () => {
	const values = toFormValues();
	const q = values.questions[0];
	q.questionType = 'Matching';
	q.gradingConfig = '{"caseSensitive":true,"trimWhitespace":false,"extension":7}';
	q.answers[0].matchText = 'Woof';
	q.answers[0].explanation = 'Exact case';
	const input = toBankInput(values, 8);
	expect(JSON.parse(input.gradingConfig!)).toMatchObject({
		caseSensitive: true, trimWhitespace: false, extension: 7,
	});
	expect(input.answers[0]).toMatchObject({ matchText: 'Woof', explanation: 'Exact case' });
	expect(input.answers[0]).not.toHaveProperty('id');
});
