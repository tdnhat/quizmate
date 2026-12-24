import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import type { Member } from '../models/response/classroom.response';
import { classroomsApi } from '../api/classrooms.api';
import { CLASSROOM_MESSAGES as M } from '../configurations/messages.const';
import { ClassroomDetailContainer } from './classroom-detail.container';

vi.mock('@/shared/auth/use-session', () => ({
	useSession: () => ({ user: { id: 2, role: 'Teacher' } }),
}));

function openRoom(teacherId = 2, members: Member[] = []) {
	vi.spyOn(classroomsApi, 'detail').mockResolvedValue({
		id: 4,
		teacherId,
		teacherDisplayName: 'Teacher',
		name: 'Geometry',
		description: null,
		educationStage: 'UpperSecondary',
		curriculumId: null,
		gradeId: null,
		subjectId: null,
		subjectName: null,
		joinCode: 'ABC123',
		requireApproval: true,
		isArchived: false,
		membershipStatus: 'Active',
		activeMemberCount: 0,
		pendingMemberCount: 0,
		groupCount: 0,
		createdAt: '2026-12-13T00:00:00Z',
	});
	vi.spyOn(classroomsApi, 'members').mockResolvedValue(members);
	vi.spyOn(classroomsApi, 'groups').mockResolvedValue([]);
	render(
		<QueryClientProvider client={new QueryClient()}>
			<MemoryRouter initialEntries={['/classrooms/4']}>
				<Routes>
					<Route path="/classrooms/:classroomId" element={<ClassroomDetailContainer />} />
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
	return screen.findByRole('button', { name: UI_MESSAGES.common.actionsFor('Geometry') });
}

describe('Classroom actions', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});
	it('distinguishes an unmatched search from an empty roster and restores approval on Escape', async () => {
		const user = userEvent.setup();
		await openRoom(2, [
			{
				id: 1,
				classroomId: 4,
				studentId: 7,
				userName: 'learner',
				displayName: 'Alex',
				avatarUrl: '',
				status: 'Pending',
				joinedAt: '2026-12-13T00:00:00Z',
			},
		]);
		await user.type(await screen.findByLabelText(M.searchMembers), 'missing');
		expect(await screen.findByText(M.noMemberMatches)).toBeInTheDocument();
		expect(screen.queryByText(M.noMembers)).not.toBeInTheDocument();
		await user.keyboard('{Escape}');
		expect(
			(await screen.findAllByRole('button', { name: M.approve })).length,
		).toBeGreaterThanOrEqual(1);
	});

	it('requires the classroom name, resets on Escape and leaves failed deletion open', async () => {
		const user = userEvent.setup();
		const remove = vi
			.spyOn(classroomsApi, 'deleteRoom')
			.mockRejectedValue(new Error('Deletion failed'));
		const trigger = await openRoom();
		expect(screen.queryByRole('button', { name: M.deleteRoom })).not.toBeInTheDocument();
		async function askToDelete() {
			await user.click(trigger);
			await user.click(await screen.findByRole('menuitem', { name: M.deleteRoom }));
			const dialog = within(await screen.findByRole('alertdialog'));
			return {
				input: dialog.getByRole('textbox', { name: M.typeName('Geometry') }),
				confirm: dialog.getByRole('button', { name: M.deleteRoom }),
				cancel: dialog.getByRole('button', { name: UI_MESSAGES.common.cancel }),
			};
		}
		const first = await askToDelete();
		await waitFor(() => expect(first.cancel).toHaveFocus());
		expect(first.confirm).toBeDisabled();
		await user.type(first.input, 'Geometr');
		expect(first.confirm).toBeDisabled();
		await user.type(first.input, 'y');
		expect(first.confirm).toBeEnabled();
		await user.keyboard('{Escape}');
		await waitFor(() => expect(trigger).toHaveFocus());
		expect(remove).not.toHaveBeenCalled();
		const second = await askToDelete();
		expect(second.input).toHaveValue('');
		await user.type(second.input, 'Geometry');
		await user.click(second.confirm);
		expect(await screen.findByRole('alert')).toHaveTextContent('Deletion failed');
		expect(remove).toHaveBeenCalledWith(4);
		expect(second.input).toHaveValue('Geometry');
		expect(second.confirm).toBeEnabled();
	});
	it('does not ask for a name when archiving', async () => {
		const user = userEvent.setup();
		const archive = vi.spyOn(classroomsApi, 'archive').mockResolvedValue(undefined);
		await user.click(await openRoom());
		await user.click(await screen.findByRole('menuitem', { name: M.archive }));
		const dialog = within(await screen.findByRole('alertdialog'));
		expect(dialog.queryByRole('textbox')).not.toBeInTheDocument();
		expect(archive).not.toHaveBeenCalled();
		await user.click(dialog.getByRole('button', { name: UI_MESSAGES.common.cancel }));
		expect(archive).not.toHaveBeenCalled();
	});
	it('keeps management actions out of the menu for non-owners', async () => {
		const user = userEvent.setup();
		await user.click(await openRoom(9));
		expect(await screen.findByRole('menuitem', { name: M.leave })).toBeInTheDocument();
		expect(screen.queryByRole('menuitem', { name: M.deleteRoom })).not.toBeInTheDocument();
		expect(screen.queryByRole('menuitem', { name: M.archive })).not.toBeInTheDocument();
	});
});
