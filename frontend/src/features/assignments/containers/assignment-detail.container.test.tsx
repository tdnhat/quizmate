import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import type { Submission } from '../models/response/assignment.response';
import { assignmentsApi } from '../api/assignments.api';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import AssignmentDetailContainer from './assignment-detail.container';

vi.mock('@/shared/auth/use-session', () => ({ useSession: () => ({ user: { id: 1 } }) }));

function submission(studentId: number, displayName: string): Submission {
	return {
		studentId, displayName, userName: 'student' + studentId,
		attemptCount: 0, bestScore: null, maxScore: null, bestPassRate: null,
		submissionStatus: 'NotStarted', lastSubmittedAt: null, isLate: false,
	};
}

function openAssignment(canManage: boolean, entry = '/assignments/7', rows: Submission[] = []) {
	vi.spyOn(assignmentsApi, 'detail').mockResolvedValue({
		id: 7,
		title: 'Fractions',
		classroomId: 2,
		classroomName: 'Math',
		quizId: 3,
		publishedId: 5,
		quizTitle: 'Practice quiz',
		createdById: 1,
		instructions: null,
		targetType: 'WholeClass',
		targetGroupId: null,
		targetStudentIds: [],
		mode: 'Practice',
		status: 'Published',
		startAt: null,
		dueAt: null,
		maxAttempts: null,
		shuffleQuestions: false,
		shuffleAnswers: false,
		showCorrectAnswersAfterDue: false,
		myAttemptCount: 0,
		myLatestResultId: null,
		canManage,
		submissionCount: 0,
		createdAt: '2026-12-13T00:00:00Z',
	});
	vi.spyOn(assignmentsApi, 'submissions').mockResolvedValue(rows);
	render(
		<QueryClientProvider client={new QueryClient()}>
			<MemoryRouter initialEntries={[entry]}>
				<Routes>
					<Route
						path="/assignments/:assignmentId/submissions/:studentId"
						element={<AssignmentDetailContainer />}
					/>
					<Route
						path="/assignments/:assignmentId"
						element={<AssignmentDetailContainer />}
					/>
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('Assignment actions', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});
	it('navigates only matching students and restores the opening link on Escape', async () => {
		const user = userEvent.setup();
		openAssignment(true, '/assignments/7?search=Alex', [
			submission(1, 'Alex Brown'), submission(2, 'Chris'), submission(3, 'Alex Smith'),
		]);
		const link = await screen.findByRole('link', { name: 'Alex Brown' });
		expect(screen.queryByText('Chris')).not.toBeInTheDocument();
		await user.click(link);
		const drawer = within(await screen.findByRole('dialog', { name: 'Alex Brown' }));
		expect(drawer.getByRole('button', { name: 'Previous' })).toBeDisabled();
		await user.click(drawer.getByRole('button', { name: 'Next' }));
		await screen.findByRole('dialog', { name: 'Alex Smith' });
		expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
		await user.keyboard('{Escape}');
		await waitFor(() => expect(screen.getByRole('link', { name: 'Alex Brown' })).toHaveFocus());
	});

	it('opens the permitted summary directly without inventing a score', async () => {
		openAssignment(true, '/assignments/7/submissions/1', [submission(1, 'Alex')]);
		expect(await screen.findByText('@student1')).toBeInTheDocument();
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
		expect(screen.getByText(M.statuses.NotStarted)).toBeInTheDocument();
		expect(screen.getByText(M.best).nextElementSibling).toHaveTextContent('—');
	});

	it('does not query the roster when a learner opens a direct submission URL', async () => {
		openAssignment(false, '/assignments/7/submissions/1', [submission(1, 'Alex')]);
		expect(await screen.findByText(M.unavailableSubmission)).toBeInTheDocument();
		expect(assignmentsApi.submissions).not.toHaveBeenCalled();
		expect(screen.queryByText('Alex')).not.toBeInTheDocument();
	});

	it('does not substitute another student when the requested row is absent', async () => {
		openAssignment(true, '/assignments/7/submissions/2', [submission(1, 'Alex')]);
		expect(await screen.findByText(M.unavailableSubmission)).toBeInTheDocument();
		expect(screen.queryByText('Alex')).not.toBeInTheDocument();
	});

	it('asks before deleting and lets a manager cancel', async () => {
		const user = userEvent.setup();
		const remove = vi.spyOn(assignmentsApi, 'remove').mockResolvedValue(undefined);
		openAssignment(true);
		const trigger = await screen.findByRole('button', {
			name: UI_MESSAGES.common.actionsFor('Fractions'),
		});
		expect(screen.queryByRole('button', { name: M.remove })).not.toBeInTheDocument();
		await user.click(trigger);
		await user.click(await screen.findByRole('menuitem', { name: M.remove }));
		const dialog = within(await screen.findByRole('alertdialog'));
		expect(dialog.getByRole('button', { name: M.remove })).toBeEnabled();
		await user.click(dialog.getByRole('button', { name: UI_MESSAGES.common.cancel }));
		expect(remove).not.toHaveBeenCalled();
	});
	it('keeps the start action and hides management controls for learners', async () => {
		openAssignment(false);
		expect(await screen.findByRole('button', { name: M.start })).toBeInTheDocument();
		expect(
			screen.queryByRole('button', { name: UI_MESSAGES.common.actionsFor('Fractions') }),
		).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: M.edit })).not.toBeInTheDocument();
	});
});
