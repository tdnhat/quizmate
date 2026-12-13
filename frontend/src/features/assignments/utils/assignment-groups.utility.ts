import { parseServerDate } from '@/lib/server-date';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import type { Assignment } from '../models/assignments';

const due = (item: Assignment) => parseServerDate(item.dueAt)?.getTime() ?? Infinity;
export function assignmentGroups(items: Assignment[], now = Date.now()) {
	const groups = {
		deadlines: [] as Assignment[],
		available: [] as Assignment[],
		upcoming: [] as Assignment[],
		submittedGroup: [] as Assignment[],
		ended: [] as Assignment[],
	};
	for (const item of items) {
		if (item.myAttemptCount > 0) groups.submittedGroup.push(item);
		else if (item.status === 'Closed' || due(item) <= now) groups.ended.push(item);
		else if ((parseServerDate(item.startAt)?.getTime() ?? 0) > now) groups.upcoming.push(item);
		else if (item.dueAt) groups.deadlines.push(item);
		else groups.available.push(item);
	}
	groups.deadlines.sort((a, b) => due(a) - due(b) || a.id - b.id);
	return (Object.keys(groups) as (keyof typeof groups)[])
		.filter((key) => groups[key].length)
		.map((key) => ({ title: M[key], items: groups[key] }));
}
