import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { curriculumApi } from '../api/curriculum.api';
import { SUBJECTS_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { SubjectResponse } from '../models/response/curriculum.response';
import { SubjectsOverviewContainer } from './subjects-overview.container';

function makeSubject(id: number, gradeId: number, gradeName: string, displayOrder: number, name: string): SubjectResponse {
	return {
		id,
		gradeId,
		gradeName,
		curriculumId: 1,
		educationStage: 'Primary',
		name,
		slug: `${name.toLowerCase().replace(/\s+/g, '-')}-${id}`,
		description: null,
		icon: null,
		colorPreset: 'blue',
		displayOrder,
		isFeatured: false,
		isActive: true,
		topicCount: 3,
		createdAt: '2026-12-01T00:00:00Z',
	};
}

function renderSubjects(initialEntry = '/subjects') {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>
			<MemoryRouter initialEntries={[initialEntry]}>
				<Routes>
					<Route path="/subjects" element={<SubjectsOverviewContainer />} />
				</Routes>
			</MemoryRouter>
		</QueryClientProvider>,
	);
}

describe('SubjectsOverviewContainer', () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
		vi.spyOn(curriculumApi, 'listCurriculums').mockResolvedValue([
			{
				id: 1,
				code: 'VN-MOET',
				name: 'VN MOET',
				countryCode: 'VN',
				description: null,
				displayOrder: 1,
				isActive: true,
				gradeCount: 3,
				createdAt: '2026-12-01T00:00:00Z',
			},
		]);
		vi.spyOn(curriculumApi, 'listGrades').mockResolvedValue([
			{
				id: 10,
				curriculumId: 1,
				curriculumCode: 'VN-MOET',
				educationStage: 'Primary',
				code: 'G1',
				name: 'Grade 1',
				slug: 'grade-1',
				displayOrder: 1,
				isActive: true,
				subjectCount: 1,
				createdAt: '2026-12-01T00:00:00Z',
			},
			{
				id: 20,
				curriculumId: 1,
				curriculumCode: 'VN-MOET',
				educationStage: 'Primary',
				code: 'G2',
				name: 'Grade 2',
				slug: 'grade-2',
				displayOrder: 2,
				isActive: true,
				subjectCount: 3,
				createdAt: '2026-12-01T00:00:00Z',
			},
			{
				id: 30,
				curriculumId: 1,
				curriculumCode: 'VN-MOET',
				educationStage: 'Primary',
				code: 'G3',
				name: 'Grade 3',
				slug: 'grade-3',
				displayOrder: 3,
				isActive: true,
				subjectCount: 0,
				createdAt: '2026-12-01T00:00:00Z',
			},
		]);
	});

	it('sorts and groups all grades with real uneven counts instead of truncating to pageSize 12', async () => {
		const listSpy = vi.spyOn(curriculumApi, 'listSubjects').mockResolvedValue({
			items: [
				// Returned in backend DisplayOrder-first order (Grade 2 before Grade 1 on order 2)
				makeSubject(2, 20, 'Grade 2', 1, 'Mathematics'),
				makeSubject(1, 10, 'Grade 1', 1, 'Mathematics'),
				makeSubject(3, 20, 'Grade 2', 2, 'English'),
				makeSubject(4, 20, 'Grade 2', 3, 'Science'),
			],
			totalCount: 4,
			page: 1,
			pageSize: 100,
		});

		renderSubjects();

		await waitFor(() => {
			expect(screen.getByText(/\(3\)/)).toBeInTheDocument();
		});
		expect(listSpy).toHaveBeenCalledWith(expect.objectContaining({ page: 1, pageSize: 100 }));
		const summaries = screen.getAllByText(/\(\d+\)/).map((el) => el.textContent);
		expect(summaries[0]).toContain('(1)');
		expect(summaries[1]).toContain('(3)');
		expect(screen.queryByText(/\(0\)/)).not.toBeInTheDocument();
	});

	it('falls back to flat paginated grid and banner when totalCount exceeds 100 (no partial counts)', async () => {
		const items = Array.from({ length: 100 }, (_, i) =>
			makeSubject(i + 1, 20, 'Grade 2', i + 1, `Subject ${i + 1}`),
		);
		vi.spyOn(curriculumApi, 'listSubjects').mockResolvedValue({
			items,
			totalCount: 120,
			page: 1,
			pageSize: 100,
		});

		renderSubjects();

		await waitFor(() => {
			expect(screen.getByText(SUBJECTS_BROWSE_MESSAGES.allGradesTooManyBanner)).toBeInTheDocument();
		});
		expect(screen.queryByText(/\(100\)/)).not.toBeInTheDocument();
	});

	it('shows only matching grades and exact matched counts when searching', async () => {
		const listSpy = vi.spyOn(curriculumApi, 'listSubjects').mockImplementation(async (params) => {
			if (params?.search === 'English') {
				return {
					items: [makeSubject(3, 20, 'Grade 2', 2, 'English')],
					totalCount: 1,
					page: 1,
					pageSize: 100,
				};
			}
			return {
				items: [
					makeSubject(1, 10, 'Grade 1', 1, 'Mathematics'),
					makeSubject(2, 20, 'Grade 2', 1, 'Mathematics'),
					makeSubject(3, 20, 'Grade 2', 2, 'English'),
				],
				totalCount: 3,
				page: 1,
				pageSize: 100,
			};
		});

		const user = userEvent.setup();
		renderSubjects();
		await waitFor(() => expect(screen.getByText(/\(2\)/)).toBeInTheDocument());

		const searchBox = screen.getByRole('searchbox', { name: SUBJECTS_BROWSE_MESSAGES.searchAriaLabel });
		await user.type(searchBox, 'English');

		await waitFor(() => {
			expect(listSpy).toHaveBeenCalledWith(expect.objectContaining({ search: 'English' }));
			const summaries = screen.getAllByText(/\(\d+\)/).map((el) => el.textContent);
			expect(summaries).toHaveLength(1);
			expect(summaries[0]).toContain('(1)');
		});
	});

	it('paginates to page 2 in overflow fallback mode without showing partial-count accordions', async () => {
		const page1Items = Array.from({ length: 100 }, (_, i) =>
			makeSubject(i + 1, 20, 'Grade 2', i + 1, `Subject ${i + 1}`),
		);
		const page2Items = Array.from({ length: 20 }, (_, i) =>
			makeSubject(i + 101, 20, 'Grade 2', i + 101, `Subject ${i + 101}`),
		);
		const listSpy = vi.spyOn(curriculumApi, 'listSubjects').mockImplementation(async (params) => {
			const page = params?.page ?? 1;
			return {
				items: page === 2 ? page2Items : page1Items,
				totalCount: 120,
				page,
				pageSize: 100,
			};
		});

		const user = userEvent.setup();
		renderSubjects();

		await waitFor(() => {
			expect(screen.getByText(SUBJECTS_BROWSE_MESSAGES.allGradesTooManyBanner)).toBeInTheDocument();
		});
		await user.click(screen.getByRole('button', { name: /Page 2|Trang 2/i }));

		await waitFor(() => {
			expect(listSpy).toHaveBeenCalledWith(expect.objectContaining({ page: 2, pageSize: 100 }));
			expect(screen.getByText('Subject 101')).toBeInTheDocument();
		});
		expect(screen.getByText(SUBJECTS_BROWSE_MESSAGES.allGradesTooManyBanner)).toBeInTheDocument();
		expect(screen.queryByText(/\(20\)/)).not.toBeInTheDocument();
	});

	it('clamps deep-linked page=2 to page 1 when totalCount shrinks to <=100 without showing overflow banner', async () => {
		const listSpy = vi.spyOn(curriculumApi, 'listSubjects').mockImplementation(async (params) => {
			const page = params?.page ?? 1;
			if (page > 1) {
				return { items: [], totalCount: 4, page, pageSize: 100 };
			}
			return {
				items: [
					makeSubject(1, 10, 'Grade 1', 1, 'Mathematics'),
					makeSubject(2, 20, 'Grade 2', 1, 'Mathematics'),
					makeSubject(3, 20, 'Grade 2', 2, 'English'),
					makeSubject(4, 20, 'Grade 2', 3, 'Science'),
				],
				totalCount: 4,
				page: 1,
				pageSize: 100,
			};
		});

		renderSubjects('/subjects?page=2');

		await waitFor(() => {
			expect(listSpy).toHaveBeenCalledWith(expect.objectContaining({ page: 1, pageSize: 100 }));
			expect(screen.getByText(/\(3\)/)).toBeInTheDocument();
		});
		expect(screen.queryByText(SUBJECTS_BROWSE_MESSAGES.allGradesTooManyBanner)).not.toBeInTheDocument();
		const summaries = screen.getAllByText(/\(\d+\)/).map((el) => el.textContent);
		expect(summaries[0]).toContain('(1)');
		expect(summaries[1]).toContain('(3)');
	});
});
