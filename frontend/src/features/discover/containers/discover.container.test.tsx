import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { formatDuration } from '@/lib/format';
import { DiscoverContainer } from './discover.container';

vi.mock('@/features/analytics', () => ({ LearningProgress: () => null, useLearning: () => ({ skills: {}, mistakes: {} }) }));
vi.mock('../views/discover-quizzes.view', () => ({ DiscoverQuizzesView: () => null }));
const profile = vi.hoisted(() => ({ gradeId: null as number | null }));
vi.mock('@/shared/auth/use-session', () => ({
	useSession: () => ({ user: { id: 1, role: 'Student', studentProfile: profile } }),
}));
vi.mock('@/features/account', () => ({ LearningSetupContainer: () => <h2>Grade setup</h2> }));
vi.mock('@/features/quizzes', () => ({ ResumePracticeContainer: () => null }));
vi.mock('@/features/curriculum', () => ({ subjectLabel: vi.fn() }));
vi.mock('@/features/assignments', () => ({
	useUpcomingAssignments: () => ({}),
	nextAssignment: () => undefined,
}));
vi.mock('../hooks/discover.queries', () => ({
	useDiscoverSubjects: () => ({}),
	useLearningSuggestions: () => ({ items: [] }),
	useOpenRooms: () => ({}),
}));
vi.mock('@/features/library', () => ({
	StudioOverview: () => null,
	useMyResults: () => ({
		data: {
			items: [1, 2].map((id) => ({
				id,
				quizId: 8,
				quizTitle: 'Sums',
				attemptedAt: '2026-01-01T10:00:00Z',
				timeTaken: id * 20,
				answersRevealed: id === 1,
				score: id === 1 ? 8 : 9,
				maxScore: 10,
				incorrectAnswersCount: 0,
			})),
		},
	}),
}));

const home = () => (
	<MemoryRouter>
		<DiscoverContainer />
	</MemoryRouter>
);

it('replaces setup with the edit link when the session refreshes in place', () => {
	profile.gradeId = null;
	const view = render(home());
	expect(screen.queryByText(/7-day learning streak|Daily quests|Inter-school/i)).not.toBeInTheDocument();
	expect(screen.getByText('Grade setup')).toBeInTheDocument();
	profile.gradeId = 1;
	view.rerender(home());
	expect(screen.queryByText('Grade setup')).not.toBeInTheDocument();
	expect(screen.getByRole('link', { name: 'Edit grade and interests' })).toBeInTheDocument();
});

it('distinguishes attempts in the same minute without disclosing hidden scores', () => {
	render(home());
	const links = screen.getAllByRole('link', { name: /Review attempt/ });
	expect(links).toHaveLength(2);
	expect(links[0]?.getAttribute('href')).not.toBe(links[1]?.getAttribute('href'));
	expect(links[0]).toHaveTextContent(formatDuration(20));
	expect(links[1]).toHaveTextContent(formatDuration(40));
	expect(links[0]).toHaveTextContent('8 / 10');
	expect(links[1]).not.toHaveTextContent('9 / 10');
});
