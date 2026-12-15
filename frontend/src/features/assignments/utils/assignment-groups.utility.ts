import type { AssignmentGroups } from '../models/view/assignment-groups.view';
import { parseServerDate } from '@/lib/server-date';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import type { Assignment } from '../models/response/assignment.response';

const due = (item: Assignment) => parseServerDate(item.dueAt)?.getTime() ?? Infinity;
export function assignmentGroups(items: Assignment[], now = Date.now()) {
	const groups: AssignmentGroups = {
		deadlines: [],
		available: [],
		upcoming: [],
		submittedGroup: [],
		ended: [],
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
