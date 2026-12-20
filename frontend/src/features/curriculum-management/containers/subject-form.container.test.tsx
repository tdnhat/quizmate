import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { curriculumApi, type SubjectResponse } from '@/features/curriculum';
import { ApiError } from '@/shared/api/api-error';
import { curriculumManagementApi } from '../api/curriculum-management.api';
import { SUBJECT_FORM_MESSAGES } from '../configurations/messages.const';
import { SubjectFormContainer } from './subject-form.container';

vi.mock('@/shared/ui/select', () => import('@/test/mock-select'));

const MATHS: SubjectResponse = {
	id: 7,
	gradeId: 3,
	gradeName: 'Grade 10',
	curriculumId: 1,
	educationStage: 'UpperSecondary',
	name: 'Mathematics',
	slug: 'mathematics',
	description: null,
	icon: null,
	colorPreset: 'blue',
	displayOrder: 0,
	isFeatured: false,
	isActive: true,
	topicCount: 2,
	createdAt: '2026-12-01T00:00:00Z',
};

function renderForm(editingSubject: SubjectResponse | null, onOpenChange = vi.fn()) {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<SubjectFormContainer open editingSubject={editingSubject} onOpenChange={onOpenChange} />
		</QueryClientProvider>,
	);
}

describe('SubjectFormContainer', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		vi.spyOn(curriculumApi, 'listCurriculums').mockResolvedValue([]);
		vi.spyOn(curriculumApi, 'listGrades').mockResolvedValue([]);
	});

	it('requires a grade and a name', async () => {
		const user = userEvent.setup();
		renderForm(null);

		await user.click(screen.getByRole('button', { name: SUBJECT_FORM_MESSAGES.createSubmit }));

		expect(
			await screen.findByText(SUBJECT_FORM_MESSAGES.validation.nameRequired),
		).toBeInTheDocument();
		expect(screen.getByText(SUBJECT_FORM_MESSAGES.validation.gradeRequired)).toBeInTheDocument();
		expect(screen.getByText(SUBJECT_FORM_MESSAGES.validation.curriculumRequired)).toBeInTheDocument();
		expect(screen.getAllByRole('combobox')[0]).toHaveFocus();
	});

	it('maps a 409 duplicate name under the name field', async () => {
		const user = userEvent.setup();
		const onOpenChange = vi.fn();
		vi.spyOn(curriculumManagementApi, 'updateSubject').mockRejectedValue(
			new ApiError({ status: 409, title: 'Conflict', message: 'Subject already exists.' }),
		);

		renderForm(MATHS, onOpenChange);
		await user.click(screen.getByRole('button', { name: SUBJECT_FORM_MESSAGES.editSubmit }));

		expect(await screen.findByText(SUBJECT_FORM_MESSAGES.duplicateNameError)).toBeInTheDocument();
		await waitFor(() => expect(document.activeElement).toHaveAttribute('name', 'name'));
		expect(onOpenChange).not.toHaveBeenCalledWith(false);
	});

	it('sends the grade and closes after a successful update', async () => {
		const user = userEvent.setup();
		const onOpenChange = vi.fn();
		const updateSpy = vi
			.spyOn(curriculumManagementApi, 'updateSubject')
			.mockResolvedValue(undefined);

		renderForm(MATHS, onOpenChange);
		await user.click(screen.getByRole('button', { name: SUBJECT_FORM_MESSAGES.editSubmit }));

		await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
		expect(updateSpy).toHaveBeenCalledWith(
			7,
			expect.objectContaining({ gradeId: 3, name: 'Mathematics' }),
		);
	});
});
