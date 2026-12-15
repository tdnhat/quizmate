import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it } from 'vitest';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import type { Gradebook } from '../models/response/assignment.response';
import { GradebookView } from './scores.view';

it('keeps gradebook headers and distinguishes unassigned work from unstarted work', () => {
	const blank = { bestScore: null, maxScore: null, bestPassRate: null, attemptCount: 0 };
	const book: Gradebook = {
		classroomId: 2,
		assignments: [
			{ assignmentId: 1, title: 'Algebra', dueAt: null, mode: 'Practice' },
			{ assignmentId: 2, title: 'Geometry', dueAt: null, mode: 'Exam' },
		],
		students: [{
			studentId: 7, displayName: 'Alex', userName: 'alex',
			cells: [
				{ ...blank, assignmentId: 2, submissionStatus: 'NotStarted' },
				{ ...blank, assignmentId: 1, submissionStatus: 'NotAssigned' },
			],
		}],
	};
	render(<MemoryRouter><GradebookView book={book} /></MemoryRouter>);
	const region = screen.getByRole('region', { name: M.book });
	expect(region).toHaveAttribute('tabindex', '0');
	const table = within(region).getByRole('table', { name: M.book });
	expect(within(table).getByRole('columnheader', { name: 'Algebra' })).toHaveAttribute('scope', 'col');
	expect(within(table).getByRole('rowheader', { name: 'Alex' })).toHaveAttribute('scope', 'row');
	expect(within(table).getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
		M.statuses.NotAssigned, M.statuses.NotStarted,
	]);
});
