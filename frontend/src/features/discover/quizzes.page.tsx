import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { PageTopbar } from '@/layouts/app-shell';
import {
	Button,
	Dialog,
	EmptyState,
	FieldWrapper,
	ListToolbar,
	LoadError,
	PageHeader,
	Pagination,
	Select,
	SheetContent,
	Skeleton,
} from '@/shared/ui';
import { QuizCard } from './components/quiz-card';
import { useQuizzesQuery, useSubjectsQuery } from './discover.api';

export default function QuizzesPage() {
	const [searchParams, setSearchParams] = useSearchParams();
	const [filterOpen, setFilterOpen] = React.useState(false);

	const q = searchParams.get('q') ?? '';
	const subjectId = searchParams.get('subjectId') ? Number(searchParams.get('subjectId')) : undefined;
	const difficulty = searchParams.get('difficulty') ?? '';
	const sortBy = searchParams.get('sortBy') ?? '';
	const page = Math.max(1, Number(searchParams.get('page') ?? 1) || 1);
	const pageSize = [20, 50, 100].includes(Number(searchParams.get('pageSize')))
		? Number(searchParams.get('pageSize'))
		: 20;

	const { data: subjects } = useSubjectsQuery();
	const { data, isLoading, isError, refetch } = useQuizzesQuery({
		search: q,
		subjectId,
		difficulty: difficulty || undefined,
		sortBy: sortBy || undefined,
		pageNumber: page,
		pageSize,
	});

	const updateParams = (updates: Record<string, string | undefined>, resetPage = true) => {
		const next = new URLSearchParams(searchParams);
		for (const [key, val] of Object.entries(updates)) {
			if (val) next.set(key, val);
			else next.delete(key);
		}
		if (resetPage) next.set('page', '1');
		setSearchParams(next, { replace: true });
	};

	const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = [];
	if (subjectId) {
		const subjectName = subjects?.items.find((s) => s.id === subjectId)?.name ?? 'Môn học đã chọn';
		activeChips.push({
			key: 'subjectId',
			label: subjectName,
			onRemove: () => updateParams({ subjectId: undefined }),
		});
	}
	if (difficulty) {
		const labels: Record<string, string> = {
			Beginner: 'Cơ bản',
			Intermediate: 'Trung bình',
			Advanced: 'Nâng cao',
		};
		activeChips.push({
			key: 'difficulty',
			label: labels[difficulty] ?? difficulty,
			onRemove: () => updateParams({ difficulty: undefined }),
		});
	}

	const hasFilters = Boolean(q || subjectId || difficulty);

	return (
		<div className="space-y-5">
			<PageTopbar items={[{ label: 'Trang chủ', to: APP_ROUTES.home }, { label: 'Tất cả bộ đề' }]} />
			<PageHeader
				title="Khám phá bộ đề"
				description={data ? data.totalCount + ' bộ đề phù hợp' : 'Tìm kiếm, lọc theo môn học và mức độ khó phù hợp'}
			/>

			<ListToolbar
				framed
				search={q}
				onSearchChange={(val) => updateParams({ q: val || undefined })}
				searchPlaceholder="Tìm theo tên bộ đề, từ khóa..."
				activeFilterCount={activeChips.length}
				onFilterClick={() => setFilterOpen(true)}
				filterButtonClassName="md:hidden"
				filterChips={activeChips}
				onClearAll={() => setSearchParams({}, { replace: true })}
				rightSlot={
					<>
						<Select
							aria-label="Môn học"
							value={subjectId ? String(subjectId) : ''}
							onChange={(e) => updateParams({ subjectId: e.target.value || undefined })}
							className="hidden w-44 md:block"
						>
							<option value="">Tất cả môn</option>
							{(subjects?.items ?? []).map((subject) => (
								<option key={subject.id} value={subject.id}>
									{subject.name}
								</option>
							))}
						</Select>
						<Select
							aria-label="Mức độ"
							value={difficulty}
							onChange={(e) => updateParams({ difficulty: e.target.value || undefined })}
							className="hidden w-36 md:block"
						>
							<option value="">Mọi độ khó</option>
							<option value="Beginner">Cơ bản</option>
							<option value="Intermediate">Trung bình</option>
							<option value="Advanced">Nâng cao</option>
						</Select>
						<Select
							aria-label="Sắp xếp"
							value={sortBy}
							onChange={(e) => updateParams({ sortBy: e.target.value || undefined })}
							className="w-40"
						>
							<option value="">Mới nhất</option>
							<option value="popular">Phổ biến nhất</option>
							<option value="rating">Đánh giá cao</option>
						</Select>
					</>
				}
			/>

			{isLoading ? (
				<div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
					{Array.from({ length: 6 }).map((_, idx) => (
						<Skeleton key={idx} className="h-64 w-full rounded-container" />
					))}
				</div>
			) : isError ? (
				<LoadError kind="network" onRetry={() => void refetch()} />
			) : data && data.items.length > 0 ? (
				<>
					<div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
						{data.items.map((quiz) => (
							<QuizCard key={quiz.id} quiz={quiz} />
						))}
					</div>
					<Pagination
						page={page}
						pageSize={pageSize}
						totalItems={data.totalCount}
						onPageChange={(nextPage) => updateParams({ page: String(nextPage) }, false)}
						onPageSizeChange={(nextSize) => updateParams({ pageSize: String(nextSize) })}
					/>
				</>
			) : (
				<EmptyState
					variant={hasFilters ? 'no-results' : 'no-data'}
					title={hasFilters ? 'Không tìm thấy bộ đề khớp bộ lọc' : 'Chưa có bộ đề công khai'}
					description={
						hasFilters
							? 'Thử xóa bớt bộ lọc hoặc đổi từ khóa tìm kiếm.'
							: 'Các bộ đề mới sẽ xuất hiện tại đây ngay khi được xuất bản.'
					}
					action={
						hasFilters ? (
							<Button variant="secondary" onClick={() => setSearchParams({}, { replace: true })}>
								Xóa bộ lọc
							</Button>
						) : undefined
					}
				/>
			)}

			<Dialog open={filterOpen} onOpenChange={setFilterOpen}>
				<SheetContent
					side="bottom"
					title="Lọc bộ đề"
					description="Chọn môn học và mức độ khó"
					footer={
						<>
							<Button
								variant="ghost"
								onClick={() => {
									setSearchParams({}, { replace: true });
									setFilterOpen(false);
								}}
							>
								Xóa bộ lọc
							</Button>
							<Button variant="primary" onClick={() => setFilterOpen(false)}>
								Áp dụng
							</Button>
						</>
					}
				>
					<div className="space-y-4">
						<FieldWrapper id="filter-subject" label="Môn học">
							<Select
								id="filter-subject"
								value={subjectId ? String(subjectId) : ''}
								onChange={(e) => updateParams({ subjectId: e.target.value || undefined })}
							>
								<option value="">Tất cả môn học</option>
								{(subjects?.items ?? []).map((subject) => (
									<option key={subject.id} value={subject.id}>
										{subject.name}
									</option>
								))}
							</Select>
						</FieldWrapper>
						<FieldWrapper id="filter-difficulty" label="Mức độ">
							<Select
								id="filter-difficulty"
								value={difficulty}
								onChange={(e) => updateParams({ difficulty: e.target.value || undefined })}
							>
								<option value="">Tất cả mức độ</option>
								<option value="Beginner">Cơ bản</option>
								<option value="Intermediate">Trung bình</option>
								<option value="Advanced">Nâng cao</option>
							</Select>
						</FieldWrapper>
					</div>
				</SheetContent>
			</Dialog>
		</div>
	);
}
