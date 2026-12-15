import { z } from 'zod';
import { parseServerDate } from '@/lib/server-date';
import { MODES, TARGETS } from './assignment.const';
import type { AssignmentInput } from '../models/request/assignment.request';
import type { Assignment } from '../models/response/assignment.response';
import { ASSIGNMENT_MESSAGES as M } from './messages.const';

function local(value?: string | null) {
	const d = parseServerDate(value);
	return d
		? new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19)
		: '';
}
const date = z.string().refine((v) => !v || Number.isFinite(Date.parse(v)), M.badDate);
export const schema = z
	.object({
		title: z.string().trim().min(1, M.required).max(200),
		instructions: z.string().trim().max(2000),
		startAt: date,
		dueAt: date,
		maxAttempts: z
			.string()
			.refine(
				(v) => !v || (/^[1-9][0-9]*$/.test(v) && Number(v) <= 2147483647),
				M.limitError,
			),
		mode: z.enum(['Practice', 'Exam']),
		targetType: z.enum(['WholeClass', 'Group', 'SelectedStudents']),
		targetGroupId: z.number(),
		targetStudentIds: z.array(z.number()),
		shuffleQuestions: z.boolean(),
		shuffleAnswers: z.boolean(),
		showCorrectAnswersAfterDue: z.boolean(),
	})
	.refine((v) => !v.startAt || !v.dueAt || Date.parse(v.startAt) < Date.parse(v.dueAt), {
		path: ['dueAt'],
		message: M.order,
	})
	.refine((v) => v.targetType !== 'Group' || v.targetGroupId > 0, {
		path: ['targetGroupId'],
		message: M.chooseGroup,
	})
	.refine((v) => v.targetType !== 'SelectedStudents' || v.targetStudentIds.length > 0, {
		path: ['targetStudentIds'],
		message: M.selectStudents,
	});
type Values = z.infer<typeof schema>;
export function defaults(a?: Assignment): Values {
	return {
		title: a?.title ?? '',
		instructions: a?.instructions ?? '',
		startAt: local(a?.startAt),
		dueAt: local(a?.dueAt),
		maxAttempts: a?.maxAttempts?.toString() ?? '',
		mode: a?.mode ?? 'Practice',
		targetType: a?.targetType ?? 'WholeClass',
		targetGroupId: a?.targetGroupId ?? 0,
		targetStudentIds: a?.targetStudentIds ?? [],
		shuffleQuestions: a?.shuffleQuestions ?? false,
		shuffleAnswers: a?.shuffleAnswers ?? false,
		showCorrectAnswersAfterDue: a?.showCorrectAnswersAfterDue ?? true,
	};
}
export function toInput(v: Values): AssignmentInput {
	return {
		...v,
		mode: MODES[v.mode],
		targetType: TARGETS[v.targetType],
		instructions: v.instructions || null,
		startAt: v.startAt ? new Date(v.startAt).toISOString() : null,
		dueAt: v.dueAt ? new Date(v.dueAt).toISOString() : null,
		maxAttempts: Number(v.maxAttempts) || null,
		targetGroupId: v.targetType === 'Group' ? v.targetGroupId : null,
		targetStudentIds: v.targetType === 'SelectedStudents' ? v.targetStudentIds : [],
	};
}
export function availability(
	a: Pick<
		Assignment,
		| 'status'
		| 'startAt'
		| 'dueAt'
		| 'maxAttempts'
		| 'myAttemptCount'
		| 'mode'
		| 'showCorrectAnswersAfterDue'
	>,
	now = Date.now(),
) {
	const late = (parseServerDate(a.dueAt)?.getTime() ?? Infinity) <= now;
	if (a.status === 'Closed') return M.closed;
	if ((parseServerDate(a.startAt)?.getTime() ?? 0) > now) return M.scheduled;
	if (late && a.mode === 'Exam' && a.showCorrectAnswersAfterDue) return M.released;
	if (a.maxAttempts !== null && a.myAttemptCount >= a.maxAttempts) return M.limit;
	return late ? M.late : M.open;
}
export function canStart(a: Assignment, now = Date.now()) {
	const state = availability(a, now);
	return !a.canManage && (state === M.open || state === M.late);
}
