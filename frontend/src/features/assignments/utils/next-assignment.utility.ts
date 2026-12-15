import { parseServerDate } from '@/lib/server-date';
import { canStart } from '../configurations/assignment.schema';
import type { Assignment } from '../models/response/assignment.response';
export function nextAssignment(items: Assignment[], now = Date.now()) {
	const due = (item: Assignment) => parseServerDate(item.dueAt)?.getTime() ?? Infinity;
	return items
		.filter((item) => item.myAttemptCount === 0 && canStart(item, now) && due(item) > now)
		.sort((a, b) => due(a) - due(b) || a.id - b.id)[0];
}
