import type { Assignment } from '../response/assignment.response';

export interface AssignmentGroups {
	deadlines: Assignment[];
	available: Assignment[];
	upcoming: Assignment[];
	submittedGroup: Assignment[];
	ended: Assignment[];
}
