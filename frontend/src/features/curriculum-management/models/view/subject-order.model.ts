import type { SubjectResponse } from '@/features/curriculum';
import type { SubjectOrderItem } from '../request/save-curriculum-item.request';

// The API sorts by display order, then ID. Equal ranks need distinct values for a swap to stick.
export function moveSubject(
	ordered: Pick<SubjectResponse, 'id' | 'displayOrder'>[],
	id: number,
	delta: -1 | 1,
): SubjectOrderItem[] {
	const index = ordered.findIndex((row) => row.id === id);
	const target = index + delta;
	if (index < 0 || !ordered[target]) return [];

	const next = [...ordered];
	[next[index], next[target]] = [next[target], next[index]];
	let previous = -1;
	const changes: SubjectOrderItem[] = [];
	next.forEach((row, position) => {
		const displayOrder = Math.max(ordered[position].displayOrder, previous + 1);
		if (row.displayOrder !== displayOrder) changes.push({ subjectId: row.id, displayOrder });
		previous = displayOrder;
	});
	return changes;
}
