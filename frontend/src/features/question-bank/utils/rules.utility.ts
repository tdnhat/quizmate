import type { Rule, Scope, Filters } from '../models/question-bank';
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

export function previewFilters(rule: Rule, scope: Scope, subjectId?: number): Filters {
	return {
		subjectId,
		scope,
		page: 1,
		topicId: rule.topicId ?? undefined,
		cognitiveLevel: rule.cognitiveLevel ?? undefined,
		questionType: rule.questionType ?? undefined,
	};
}
