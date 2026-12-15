import { describe, expect, it } from 'vitest';
import { toFormValues } from '@/features/quiz-studio';
import { toBankInput } from './item.mapper';
describe('bank item mapping', () => {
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
