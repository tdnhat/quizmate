import { describe, expect, it } from 'vitest';
import { createEmptyAnswer, createEmptyQuestion, toFormValues, toSaveDraftRequest, toStudioQuestion } from '../mappers/quiz-studio-form.mapper';
import { validateForPublish } from './validate-for-publish.utility';
import { BLANK_MARKER, planBlankEdit, variantTarget } from './fill-blank.utility';

describe('one blank in the question text', () => {
	it('keeps spaces, accented text and surrounding Markdown intact', () => {
		const text = '🇻🇳 **Thủ đô** là Hà Nội .';
		const edit = planBlankEdit(text, text.indexOf(' Hà'), text.indexOf('.'), 'MarkdownLatex');
		expect(edit).toEqual({ text: '🇻🇳 **Thủ đô** là ⟦①⟧ .', variant: 'Hà Nội', moving: false });
	});

	it('maps textarea offsets back to stored CRLF lines and avoids splitting an emoji', () => {
		expect(planBlankEdit('A\r\nHà Nội.', 2, 8, 'PlainText')).toEqual({
			text: 'A\r\n⟦①⟧.', variant: 'Hà Nội', moving: false,
		});
		expect(planBlankEdit('🌏', 1, 1, 'PlainText')).toEqual({ error: 'selection' });
	});

	it('does not split decomposed Vietnamese, flags, emoji modifiers or joined emoji', () => {
		for (const cluster of ['a\u0306\u0301', '🇻🇳', '👍🏽', '👩‍🏫']) {
			for (let i = 1; i < cluster.length; i++) {
				expect(planBlankEdit(cluster, 0, i, 'PlainText')).toEqual({ error: 'selection' });
				expect(planBlankEdit(cluster, i, i, 'PlainText')).toEqual({ error: 'selection' });
			}
			expect(planBlankEdit(cluster, 0, cluster.length, 'PlainText')).toMatchObject({ variant: cluster });
		}
	});

	it('guards nested URLs, fenced code, inline code and multiline math but allows text after them', () => {
		for (const code of ['[ref](a(b)x)', '\x60\x60x\x60\x60', '~~~\nx\n~~~', '\\(x\\)', '\\[\nx\n\\]', '$$\nx\n$$']) {
			const text = code + ' end';
			const i = text.indexOf('x');
			expect(planBlankEdit(text, i, i + 1, 'MarkdownLatex')).toEqual({ error: 'markup' });
			expect(planBlankEdit(text, text.length - 3, text.length, 'MarkdownLatex')).toMatchObject({ variant: 'end' });
		}
	});

	it('inserts at the cursor and moves the same marker in either direction', () => {
		expect(planBlankEdit('ab', 1, 1, 'PlainText')).toMatchObject({ text: 'a⟦①⟧b', variant: '' });
		expect(planBlankEdit('⟦①⟧ab', 5, 5, 'PlainText')).toMatchObject({ text: 'ab⟦①⟧', moving: true });
		expect(planBlankEdit('ab⟦①⟧', 0, 0, 'PlainText')).toMatchObject({ text: '⟦①⟧ab', moving: true });
		expect(planBlankEdit('ab⟦①⟧', 0, 1, 'PlainText')).toEqual({ error: 'moveOnly' });
		expect(planBlankEdit('⟦①⟧ ⟦①⟧', 0, 0, 'PlainText')).toEqual({ error: 'multiple' });
	});

	it('guards whitespace, multiline selections and markup without changing the source', () => {
		expect(planBlankEdit('a  b', 1, 3, 'PlainText')).toEqual({ error: 'selection' });
		expect(planBlankEdit('a\nb', 0, 3, 'PlainText')).toEqual({ error: 'selection' });
		for (const text of ['$x+1$', '$$x$$', '`x`', '[link](x)']) {
			const i = text.indexOf('x');
			expect(planBlankEdit(text, i, i + 1, 'MarkdownLatex')).toEqual({ error: 'markup' });
		}
		expect(planBlankEdit('$x$ is one', 7, 10, 'MarkdownLatex')).toMatchObject({ text: '$x$ is ⟦①⟧' });
	});

	it('reuses accepted answers and never overwrites a conflicting or explained row', () => {
		const q = createEmptyQuestion('FillInTheBlank');
		expect(variantTarget(q, 'Hanoi')).toEqual({ kind: 'fill', index: 0 });
		q.answers = [
			createEmptyAnswer({ id: 5, text: 'Hanoi', isCorrect: true }),
			createEmptyAnswer({ id: 6, text: 'Hue', isCorrect: false }),
			createEmptyAnswer({ isCorrect: true, explanation: 'Preserve' }),
		];
		expect(variantTarget(q, 'hanoi')).toEqual({ kind: 'reuse', index: 0 });
		expect(variantTarget(q, 'Hue')).toEqual({ kind: 'conflict', index: 1 });
		expect(variantTarget(q, 'Hà Nội')).toEqual({ kind: 'append', index: 3 });
		q.caseSensitive = true;
		expect(variantTarget(q, 'hanoi')).toEqual({ kind: 'conflict', index: 0 });
	});

	it.each(['Capital?', 'Capital: ____', 'Capital: ⟦①⟧'])('round trips %s with saved IDs and grading', (text) => {
		const original = {
			id: 9, sectionName:'Geography', outlineTitle:'Capital city', questionType: 'FillInTheBlank', text, topicId: 2, points: 4,
			timeLimitSeconds: 15, cognitiveLevel: 'Understand', contentFormat: 'MarkdownLatex',
			imageUrl: null, audioUrl: null, explanation: 'Note',
			gradingConfig: '{"caseSensitive":true,"trimWhitespace":false}',
			answers: [
				{ id: 1, text: 'Hà Nội', isCorrect: true, explanation: 'City', matchText: null, orderIndex: null },
				{ id: 2, text: 'Hue', isCorrect: false, explanation: 'Other', matchText: null, orderIndex: null },
			],
		};
		const q = toStudioQuestion(original);
		q.answers.splice(1, 0, createEmptyAnswer({ isCorrect: true }));
		const form = { ...toFormValues(), title: 'Cities', questions: [q] };
		expect(toSaveDraftRequest(form).questions[0]).toEqual(original);
		expect(validateForPublish(form)).toEqual([]);
		q.text = BLANK_MARKER.repeat(2);
		expect(validateForPublish(form)).toMatchObject([{ field: 'text', questionIndex: 0 }]);
	});
});
