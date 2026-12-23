import { StatusBadge } from '@/shared/ui/status-badge';
import { availability } from '../configurations/assignment.schema';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import type { Assignment, Cell } from '../models/response/assignment.response';

export function AssignmentStatus({ assignment }: { assignment: Assignment }) {
	const label = availability(assignment);
	if (label === M.limit && !assignment.canManage)
		return <StatusBadge tone="neutral">{M.tries(assignment.myAttemptCount, assignment.maxAttempts)}</StatusBadge>;
	const tone = label === M.open ? 'success' : label === M.late ? 'warning'
		: label === M.scheduled || label === M.released ? 'info' : 'neutral';
	return <StatusBadge tone={tone}>{label}</StatusBadge>;
}

const tones = {
	NotAssigned: 'neutral',
	NotStarted: 'info',
	Submitted: 'success',
	Late: 'warning',
} as const;

export function SubmissionStatus({ status }: { status: Cell['submissionStatus'] }) {
	return <StatusBadge tone={tones[status]}>{M.statuses[status]}</StatusBadge>;
}
