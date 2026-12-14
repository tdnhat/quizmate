import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { curriculumApi, type SubjectResponse } from '@/features/curriculum';
import { curriculumManagementApi } from '../api/curriculum-management.api';
import { SUBJECT_DELETE_MESSAGES, SUBJECT_LIST_MESSAGES } from '../configurations/messages.const';
import { CurriculumManagementContainer } from './curriculum-management.container';

vi.mock('@/shared/ui/select', () => import('@/test/mock-select'));

function subject(id: number, name: string): SubjectResponse {
	return {
		id,
		gradeId: 3,
		gradeName: 'Grade 10',
		curriculumId: 1,
		educationStage: 'UpperSecondary',
		name,
		slug: name.toLowerCase(),
		description: null,
		icon: null,
		colorPreset: 'blue',
		displayOrder: id,
		isFeatured: false,
		isActive: true,
		topicCount: 0,
		createdAt: '2026-12-01T00:00:00Z',
	};
}

function renderPage(entry = '/admin/curriculum') {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<MemoryRouter initialEntries={[entry]}>
				<CurriculumManagementContainer />
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('CurriculumManagementContainer', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		vi.spyOn(curriculumApi, 'listCurriculums').mockResolvedValue([]);
		vi.spyOn(curriculumApi, 'listGrades').mockResolvedValue([]);
		vi.spyOn(curriculumApi, 'listSubjects').mockResolvedValue({
			items: [subject(1, 'Mathematics'), subject(2, 'Physics')],
			totalCount: 2,
			page: 1,
			pageSize: 15,
		});
	});

	it('can reactivate an inactive curriculum from the admin list', async () => {
		const user = userEvent.setup();
		vi.spyOn(curriculumManagementApi, 'listCurriculums').mockResolvedValue([
			{
				id: 9,
				name: 'National',
				code: 'N',
				countryCode: null,
				description: null,
				displayOrder: 0,
				isActive: false,
				gradeCount: 0,
				createdAt: '2026-12-01T00:00:00Z',
			},
		]);
		const toggle = vi
			.spyOn(curriculumManagementApi, 'toggleCurriculum')
			.mockResolvedValue(undefined);
		renderPage('/admin/curriculum?tab=curriculums');
		await user.click(await screen.findByRole('button', { name: 'Actions for National' }));
		await user.click(await screen.findByRole('menuitem', { name: 'Activate' }));
		await waitFor(() => expect(toggle.mock.calls[0]?.[0]).toBe(9));
		expect(curriculumApi.listSubjects).not.toHaveBeenCalled();
	});

	it('asks for inactive subjects only when the URL says so', async () => {
		renderPage('/admin/curriculum?isActive=false');
		await screen.findByText('Mathematics');
		expect(curriculumApi.listSubjects).toHaveBeenCalledWith(
			expect.objectContaining({ isActive: false }),
		);
	});

	it('allows cancelling deactivation and keeps one error visible on failure', async () => {
		const user = userEvent.setup();
		let fail!: () => void;
		const toggle = vi.spyOn(curriculumManagementApi, 'toggleSubjectActive').mockImplementation(
			() => new Promise<never>((_, reject) => {
				fail = () => reject(new Error('Cannot deactivate'));
			}),
		);
		renderPage();
		const open = async () => {
			await user.click(await screen.findByRole('button', {
				name: SUBJECT_LIST_MESSAGES.rowActionsAriaLabel('Mathematics'),
			}));
			await user.click(await screen.findByRole('menuitem', { name: 'Deactivate' }));
			await screen.findByRole('alertdialog');
		};

		await open();
		const cancel = screen.getByRole('button', { name: 'Cancel' });
		await waitFor(() => expect(cancel).toHaveFocus());
		await user.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
		await open();
		await user.click(screen.getByRole('button', { name: 'Cancel' }));
		await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
		expect(toggle).not.toHaveBeenCalled();

		await open();
		const confirm = screen.getByRole('button', { name: 'Deactivate' });
		await user.dblClick(confirm);
		await waitFor(() => expect(toggle).toHaveBeenCalledTimes(1));
		expect(confirm).toBeDisabled();
		fail();
		await screen.findByRole('alert');
		expect(toggle).toHaveBeenCalledTimes(1);
		expect(screen.getByRole('alertdialog')).toBeInTheDocument();
	});

	it('keeps the delete dialog open until the request resolves', async () => {
		const user = userEvent.setup();
		let resolveDelete!: () => void;
		const deleteSpy = vi.spyOn(curriculumManagementApi, 'deleteSubject').mockImplementation(
			() =>
				new Promise<void>((resolve) => {
					resolveDelete = resolve;
				}),
		);

		renderPage();
		await user.click(
			await screen.findByRole('button', {
				name: SUBJECT_LIST_MESSAGES.rowActionsAriaLabel('Mathematics'),
			}),
		);
		await user.click(
			screen.getByRole('menuitem', { name: SUBJECT_LIST_MESSAGES.actions.delete }),
		);
		await user.click(
			await screen.findByRole('button', { name: SUBJECT_DELETE_MESSAGES.confirmButton }),
		);

		expect(deleteSpy).toHaveBeenCalledWith(1);
		expect(
			screen.getByRole('button', { name: SUBJECT_DELETE_MESSAGES.confirmButton }),
		).toBeDisabled();
		await user.keyboard('{Escape}');
		expect(deleteSpy).toHaveBeenCalledTimes(1);
		expect(screen.getByRole('alertdialog')).toBeInTheDocument();

		resolveDelete();
		await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
	});
});
