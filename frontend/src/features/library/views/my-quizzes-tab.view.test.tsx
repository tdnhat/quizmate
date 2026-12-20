import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { QuizSummaryResponse } from '@/features/quizzes';
import { LIBRARY_MESSAGES } from '../configurations/messages.const';
import { MyQuizzesTabView } from './my-quizzes-tab.view';

function makeQuiz(id: number, isPublic: boolean, status: 'Published' | 'Draft'): QuizSummaryResponse {
	return {
		id,
		title: `Quiz ${id}`,
		description: null,
		createdAt: '2026-12-01T00:00:00Z',
		updatedAt: null,
		publishedAt: status === 'Published' ? '2026-12-01T00:00:00Z' : null,
		publishedId: status === 'Published' ? id + 100 : null,
		thumbnail: null,
		timeMinutes: null,
		questionCount: 1,
		difficulty: 'Beginner',
		passingScore: 70,
		isPublic,
		status,
		rating: 0,
		completions: 0,
		educationStage: 'Primary',
		curriculumId: 1,
		gradeId: 2,
		subjectId: 1,
		subjectName: 'Mathematics',
		subjectSlug: 'mathematics',
		primaryTopicId: null,
		primaryTopicName: null,
		owner: {
			id: 1,
			email: null,
			userName: 'student',
			displayName: 'Student',
			avatarUrl: '',
			phoneNumber: null,
			role: 'Student',
			createdAt: '2026-12-01T00:00:00Z',
		},
		tags: [],
	};
}

describe('MyQuizzesTabView visibility badges', () => {
	it('distinguishes Published+Private from Published+Public', () => {
		render(
			<MemoryRouter>
				<MyQuizzesTabView
					quizzes={[
						{ ...makeQuiz(1, false, 'Published'), hasUnpublishedChanges: true },
						makeQuiz(2, true, 'Published'),
					]}
					isLoading={false}
					isError={false}
					isNarrowing={false}
					onRetry={vi.fn()}
					onClearFilters={vi.fn()}
					onEdit={vi.fn()}
					onHost={vi.fn()}
					onToggleVisibility={vi.fn()}
					onDuplicate={vi.fn()}
					onArchive={vi.fn()}
					onReactivate={vi.fn()}
					onDelete={vi.fn()}
				/>
			</MemoryRouter>,
		);

		expect(screen.getAllByText(LIBRARY_MESSAGES.mine.privateBadge)).toHaveLength(1);
		expect(screen.getAllByText(LIBRARY_MESSAGES.mine.publicBadge)).toHaveLength(1);
		expect(screen.getByText(LIBRARY_MESSAGES.mine.unpublishedBadge)).toBeInTheDocument();
	});
});
