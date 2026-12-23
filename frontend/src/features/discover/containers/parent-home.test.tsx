import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { it, expect, vi } from 'vitest';
import { ParentHome } from './parent-home';

const fixture = vi.hoisted(() => ({ linked: true, studentId: 7, skillId: 7, forget: vi.fn() }));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
	...(await importOriginal<typeof import('@tanstack/react-query')>()),
	useQueryClient: () => null,
}));
vi.mock('@/features/family', () => ({
	ReportPanel: () => null,
	useLinks: () => ({
		children: {
			data: fixture.linked ? [{ studentId: 7, linkId: 42, displayName: 'Child A' }] : [],
		},
	}),
	useDashboard: () => ({
		data: {
			studentId: fixture.studentId,
			displayName: 'Private report',
			skillMap: { studentId: fixture.skillId, items: [] },
			studySecondsLast7Days: 3600,
			quizzesCompletedLast7Days: 2,
			averagePassRateLast7Days: 80,
			assignmentsCompletedLast7Days: 1,
			pendingAssignmentsCount: 0,
		},
	}),
	lostAccess: () => false,
	forgetReports: fixture.forget,
}));
it.each([
	[7, 7],
	[7, 9],
	[9, 7],
])('checks both report identities (%i, %i)', (student, skills) => {
	fixture.studentId = student;
	fixture.skillId = skills;
	fixture.forget.mockClear();
	render(
		<MemoryRouter>
			<ParentHome user={2} />
		</MemoryRouter>,
	);
	if (student === 7 && skills === 7) {
		expect(screen.getByText(/Private report/)).toBeInTheDocument();
		expect(fixture.forget).not.toHaveBeenCalled();
		expect(
			screen.queryByText(/Latest teacher feedback|Upcoming activities/),
		).not.toBeInTheDocument();
	} else {
		expect(screen.queryByText(/Private report/)).not.toBeInTheDocument();
		expect(screen.getByRole('alert')).toBeInTheDocument();
		expect(fixture.forget).toHaveBeenCalledWith(null, 2);
	}
});

it('shows one link prompt and keeps both dashboard anchors without a child', () => {
	fixture.linked = false;
	try {
		render(
			<MemoryRouter>
				<ParentHome user={2} />
			</MemoryRouter>,
		);
		const prompt = screen.getByText(/Link a child/);
		expect(prompt).toHaveAttribute('id', 'skills');
		expect(prompt.closest('#progress')).not.toBeNull();
		expect(screen.getByRole('link')).toHaveAttribute('href', '/family');
	} finally {
		fixture.linked = true;
	}
});
