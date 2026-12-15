import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { classroomsApi } from '../api/classrooms.api';
import { CLASSROOM_MESSAGES as M } from '../configurations/messages.const';
import type { Classroom } from '../models/response/classroom.response';
import { ClassroomsContainer } from './classrooms.container';
import { MemberPicker } from '../views/member-picker.view';

vi.mock('@/shared/auth/use-session', () => ({
	useSession: () => ({ user: { id: 7, role: 'Student', personas: ['Student'] } }),
}));
const room: Classroom = {
	id: 4,
	name: 'Geometry',
	teacherId: 2,
	teacherDisplayName: 'Teacher',
	description: null,
	educationStage: 'UpperSecondary',
	curriculumId: null,
	gradeId: null,
	subjectId: null,
	subjectName: null,
	joinCode: '',
	isArchived: false,
	requireApproval: true,
	activeMemberCount: 2,
	pendingMemberCount: 1,
	groupCount: 1,
	createdAt: '2026-12-13T00:00:00Z',
	membershipStatus: 'Pending',
};
function renderList(entry = '/classrooms?tab=teaching') {
	const client = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={client}>
			<MemoryRouter initialEntries={[entry]}>
				<ClassroomsContainer />
			</MemoryRouter>
		</QueryClientProvider>,
	);
}
describe('Classroom enrollment', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
	});
	it('restores page two and preserves archived visibility when searching', async () => {
		const user = userEvent.setup();
		const enrolled = vi.spyOn(classroomsApi, 'enrolled').mockResolvedValue({
			items: [room], page: 2, pageSize: 50, totalCount: 51,
		});
		renderList('/classrooms?tab=enrolled&search=Geo&archived=1&page=2&pageSize=50');
		await screen.findByText(room.name);
		const filter = { page: 2, pageSize: 50, search: 'Geo', includeArchived: true };
		expect(enrolled).toHaveBeenCalledWith(filter);
		await user.type(screen.getByLabelText(M.search), 'm');
		await waitFor(() => expect(enrolled).toHaveBeenLastCalledWith({
			...filter, search: 'Geom', page: 1,
		}));
	});

	it('keeps a pending student out of the classroom until approval', async () => {
		const teaching = vi.spyOn(classroomsApi, 'teaching');
		const page = { items: [room], page: 1, pageSize: 20, totalCount: 1 };
		vi.spyOn(classroomsApi, 'enrolled')
			.mockResolvedValueOnce(page)
			.mockResolvedValue({ ...page, items: [{ ...room, membershipStatus: 'Active' }] });
		renderList();
		expect(await screen.findByText(M.pending)).toBeInTheDocument();
		expect(screen.queryByRole('link', { name: room.name })).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: M.newRoom })).not.toBeInTheDocument();
		expect(teaching).not.toHaveBeenCalled();
		window.dispatchEvent(new Event('visibilitychange'));
		expect(await screen.findByRole('link', { name: room.name })).toHaveAttribute(
			'href',
			'/classrooms/4',
		);
	});
	it('does not submit a pending learner as a group member', async () => {
		const user = userEvent.setup();
		const change = vi.fn();
		const member = {
			id: 1,
			classroomId: 4,
			studentId: 7,
			displayName: 'Learner',
			userName: 'first',
			avatarUrl: '',
			joinedAt: room.createdAt,
		};
		render(
			<MemberPicker
				members={[
					{ ...member, status: 'Active' },
					{ ...member, id: 2, studentId: 8, userName: 'second', status: 'Pending' },
				]}
				ids={[]}
				disabled={false}
				onChange={change}
			/>,
		);
		expect(screen.getAllByRole('checkbox')).toHaveLength(1);
		await user.click(screen.getByRole('checkbox'));
		await waitFor(() => expect(change).toHaveBeenCalledWith([7]));
	});
});
