import { useSearchParams } from 'react-router-dom';
import { parseEntityId } from '@/lib/entity-id';
import type { ListMistakesRequest as Filter } from '../models/request/list-mistakes.request';

export function useAnalyticsFilter(defaultSubject?: number | null) {
	const [params, setParams] = useSearchParams();
	const read = (key: string) => parseEntityId(params.get(key) ?? undefined);
	const subjectId = params.has('subjectId') ? read('subjectId') : defaultSubject ?? undefined;
	const filter: Filter = {
		subjectId,
		topicId: subjectId ? read('topicId') : undefined,
		page: read('page') ?? 1,
		includeResolved: params.get('includeResolved') === '1',
	};

	function update(patch: Partial<Filter>) {
		const next = new URLSearchParams(params);
		next.delete('page');
		if ('subjectId' in patch) next.delete('topicId');
		for (const [key, value] of Object.entries(patch)) {
			if (key === 'subjectId' && !value && defaultSubject) next.set(key, 'default');
			else if (value) next.set(key, value === true ? '1' : String(value));
			else next.delete(key);
		}
		setParams(next);
	}

	return { filter, update };
}
