import { parseEntityId } from '@/lib/entity-id';
import { listPaging } from '@/shared/api/list-paging';
import { QUESTION_TYPES } from '@/shared/types/enums';
import type { Filters } from '../models/question-bank';

export const levels = ['Remember', 'Understand', 'Apply', 'Analyze'];

function optionIndex(value: string | null, options: readonly string[]) {
	if (!value || !/^\d+$/.test(value)) return undefined;
	return Number(value) < options.length ? Number(value) : undefined;
}

export function readBankFilters(params: URLSearchParams): Filters {
	const scope = params.get('scope');
	const subjectId = parseEntityId(params.get('subjectId') ?? undefined);
	return {
		...listPaging(params),
		scope: scope === 'public' || scope === 'all' ? scope : 'mine',
		subjectId,
		topicId: subjectId ? parseEntityId(params.get('topicId') ?? undefined) : undefined,
		search: params.get('search') || undefined,
		tag: params.get('tag') || undefined,
		questionType: optionIndex(params.get('questionType'), QUESTION_TYPES),
		cognitiveLevel: optionIndex(params.get('cognitiveLevel'), levels),
	};
}

export function bankParams(filter: Filters) {
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(filter)) {
		if (value != null && value !== '') params.set(key, String(value));
	}
	return params;
}

export function bankSearch(value: string) {
	const match = /(?:^|\s)#([^\s#]+)$/.exec(value);
	return match
		? { search: value.slice(0, match.index).trim() || undefined, tag: match[1] }
		: { search: value || undefined, tag: undefined };
}
