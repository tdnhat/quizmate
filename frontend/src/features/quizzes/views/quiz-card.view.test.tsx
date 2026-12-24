import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { QuizSummaryResponse } from '../models/response/quiz.response';
import { QuizCardView } from './quiz-card.view';

const quiz: QuizSummaryResponse = {
	id: 42,
	title: 'Thủ đô các nước Đông Nam Á',
	description: null,
	createdAt: '2026-12-01',
	updatedAt: null,
	publishedAt: '2026-12-02',
	publishedId: 12,
	thumbnail: null,
	timeMinutes: 10,
	questionCount: 3,
	difficulty: 'Beginner',
	passingScore: 70,
	isPublic: true,
	status: 'Published',
	rating: 0,
	completions: 0,
	educationStage: 'LowerSecondary',
	curriculumId: 1,
	gradeId: 6,
	subjectId: 5,
	subjectName: 'Geography · Grade 6',
	subjectSlug: 'geography',
	primaryTopicId: null,
	primaryTopicName: null,
	owner: {
		id: 4,
		email: null,
		userName: null,
		displayName: 'QuizMate',
		avatarUrl: '',
		phoneNumber: null,
		role: 'User',
		createdAt: '2026-12-01',
	},
	tags: [],
};

describe('QuizCardView', () => {
	it('falls back to artwork and only shows real engagement', () => {
		const { container } = render(
			<MemoryRouter>
				<QuizCardView quiz={{ ...quiz, thumbnail: '/broken.jpg', completions: 27 }} />
			</MemoryRouter>,
		);
		const cover = container.querySelector('img[src="/broken.jpg"]')!;
		fireEvent.error(cover);
		expect(cover).not.toBeInTheDocument();
		expect(container.querySelector('img[src="/light-cyan/history.png"]')).toBeInTheDocument();
		expect(container.querySelector('svg[viewBox="0 0 320 180"]')).toBeInTheDocument();
		expect(screen.getByText('27 plays')).toBeInTheDocument();
		expect(screen.queryByText('Rating')).not.toBeInTheDocument();
	});

	it.each([
		['compact', null],
		['card', null],
		['card', '/example-cover.png'],
		['row', null],
		['row', '/example-cover.png'],
	] as const)('%s has one named quiz link with thumbnail %s', async (layout, thumbnail) => {
		const user = userEvent.setup();
		render(
			<MemoryRouter>
				<QuizCardView
					layout={layout}
					quiz={{ ...quiz, thumbnail }}
					actions={<button type="button">Save</button>}
				/>
			</MemoryRouter>,
		);
		const link = screen.getByRole('link', { name: quiz.title });
		expect(screen.getAllByRole('link')).toHaveLength(1);
		expect(link).toHaveAttribute('href', '/quizzes/42');
		await user.tab();
		expect(link).toHaveFocus();
		await user.tab();
		expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
	});
});
