import type { Rule } from './question-bank';
export function emptyRule(): Rule {
	return { topicId: null, questionType: null, cognitiveLevel: null, count: 1 };
}
export function overlaps(rules: Rule[]) {
	return rules.some((a, i) =>
		rules
			.slice(i + 1)
			.some((b) =>
				(['topicId', 'questionType', 'cognitiveLevel'] as const).every(
					(k) => a[k] === null || b[k] === null || a[k] === b[k],
				),
			),
	);
}
export function validCount(count: number) {
	return Number.isInteger(count) && count >= 1 && count <= 100;
}
