import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { assignmentsApi } from '../api/assignments.api';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import AssignmentDetailContainer from './assignment-detail.container';

vi.mock('@/shared/auth/use-session', () => ({ useSession: () => ({ user: { id: 1 } }) }));

function openAssignment(canManage: boolean) {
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
	vi.spyOn(assignmentsApi, 'submissions').mockResolvedValue([]);
	render(
		<QueryClientProvider client={new QueryClient()}>
			<MemoryRouter initialEntries={['/assignments/7']}>
				<Routes>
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
