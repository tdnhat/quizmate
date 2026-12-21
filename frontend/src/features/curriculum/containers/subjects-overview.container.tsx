import { Link } from 'react-router-dom';
import { localize as t } from '@/lib/language';
import { Button } from '@/shared/ui/button';
import { usePopularQuizzes } from '@/features/quizzes';
import { QuizRow } from '@/features/discover/views/discover-quizzes.view';
import { LoadError } from '@/shared/ui/load-error';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { GradeNavigationView } from '../views/grade-navigation.view';
import { Pagination } from '@/shared/ui/pagination';
import { ListToolbar } from '@/shared/ui/list-toolbar';
import { PageHeader } from '@/shared/ui/page-header';
import { SUBJECTS_BROWSE_MESSAGES } from '../configurations/messages.const';
import { useCurriculumOptions, useSubjects } from '../hooks/curriculum.queries';
import {
	isSubjectsFilterNarrowing,
	parseSubjectsFilter,
	type SubjectsFilterState,
	toListSubjectsRequest,
	toSubjectsSearchParams,
} from '../models/view/subjects-filter.model';
import { SubjectGridView } from '../views/subject-grid.view';

const ALL_GRADES_PAGE_SIZE = 100;

export function SubjectsOverviewContainer() {
	const [searchParams, setSearchParams] = useSearchParams();
	const filter = useMemo(() => parseSubjectsFilter(searchParams), [searchParams]);
	const request = useMemo(() => toListSubjectsRequest(filter), [filter]);
	const isNarrowing = isSubjectsFilterNarrowing(filter);
	const { curriculums, curriculumId, grades, options } = useCurriculumOptions();
	const queryRequest = filter.gradeId
		? { ...request, curriculumId: curriculumId ?? undefined }
		: { ...request, pageSize: ALL_GRADES_PAGE_SIZE, curriculumId: curriculumId ?? undefined };
	const popular = usePopularQuizzes(filter.gradeId);
	const subjects = useSubjects(queryRequest, !!curriculumId);

	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);

	const updateFilter = useCallback(
		(patch: Partial<SubjectsFilterState>, resetPage = true) => {
			const next: SubjectsFilterState = {
				...filter,
				...patch,
				page: resetPage ? 1 : (patch.page ?? filter.page),
			};
			setSearchParams(toSubjectsSearchParams(next), { replace: patch.search !== undefined });
		},
		[filter, setSearchParams],
	);
	const page = subjects.data;
	const [expanded, setExpanded] = useState(false);
	const hasOverflow =
		!filter.gradeId &&
		Boolean(page && page.totalCount > ALL_GRADES_PAGE_SIZE) &&
		!subjects.isError;
	const showPreview = !isNarrowing && !hasOverflow && !!page && page.items.length > 6;
	const totalPages = page ? Math.max(1, Math.ceil(page.totalCount / page.pageSize)) : 1;
	const isOutOfRangePage = Boolean(page && !subjects.isError && filter.page > totalPages);
	const gradeCounts = new Map<number, number>();
	if (
		!filter.gradeId &&
		!subjects.isError &&
		!subjects.isPlaceholderData &&
		page?.page === 1 &&
		page.items.length === page.totalCount
	) {
		for (const item of page.items)
			gradeCounts.set(item.gradeId, (gradeCounts.get(item.gradeId) ?? 0) + 1);
	}

	useEffect(() => {
		if (!isOutOfRangePage) return;
		setSearchParams(toSubjectsSearchParams({ ...filter, page: totalPages }), { replace: true });
	}, [filter, isOutOfRangePage, setSearchParams, totalPages]);

	return (
		<div className="studio-dashboard space-y-6">
			<PageHeader
				title={t('Subjects & quiz bank', 'Môn học & Ngân hàng đề thi')}
				subtitle={t(
					'Find practice by grade and subject, or create a quiz in Studio.',
					'Tìm kiếm bài tập theo lớp và môn học, hoặc tạo đề mới trong Studio.',
				)}
				breadcrumbs={[
					{ label: SUBJECTS_BROWSE_MESSAGES.breadcrumbHome, to: APP_ROUTES.home },
					{ label: SUBJECTS_BROWSE_MESSAGES.breadcrumbSubjects },
				]}
			/>

			<section className="space-y-4 rounded-container border bg-surface p-5">
				{curriculums.isError && (
					<LoadError mode="inline" onRetry={() => void curriculums.refetch()} />
				)}
				{grades.isError && (
					<LoadError mode="inline" onRetry={() => void grades.refetch()} />
				)}
				<ListToolbar
					searchLabel={SUBJECTS_BROWSE_MESSAGES.searchAriaLabel}
					search={filter.search}
					fields={[]}
					onChange={(_, search) => updateFilter({ search })}
					onClear={() => setSearchParams({})}
				/>

				<GradeNavigationView
					grades={options}
					counts={gradeCounts}
					selected={filter.gradeId}
					onSelect={(gradeId) => updateFilter({ gradeId })}
				/>
			</section>
			<section className="flex flex-wrap items-center justify-between gap-3 rounded-container border border-brand bg-brand-subtle p-4">
				<div>
					<h2 className="font-semibold">
						{t(
							'Create a quiz for your subject?',
							'Biên soạn đề thi riêng cho môn học của bạn?',
						)}
					</h2>
					<p className="mt-1 text-sm text-text-subtle">
						{t(
							'Build a quiz and plan its question matrix.',
							'Mở QuizMate Studio để soạn câu hỏi và xây dựng ma trận đề thi.',
						)}
					</p>
				</div>
				<Button asChild size="sm">
					<Link to={APP_ROUTES.quizCreate}>
						{t('Create in Studio', 'Tạo bài mới trong Studio')} ↗
					</Link>
				</Button>
			</section>
			<section className="space-y-3">
				<h2 className="text-xs font-medium text-text-subtle uppercase">
					{SUBJECTS_BROWSE_MESSAGES.title}
				</h2>
				{hasOverflow && (
					<div
						role="status"
						className="rounded-lg border border-border-default bg-surface px-4 py-3 text-sm text-text-secondary"
					>
						{SUBJECTS_BROWSE_MESSAGES.allGradesTooManyBanner}
					</div>
				)}

				<SubjectGridView
					studioActions
					subjects={showPreview && !expanded ? (page?.items.slice(0, 6) ?? []) : (page?.items ?? [])}
					isLoading={curriculums.isLoading || subjects.isLoading || isOutOfRangePage}
					isError={subjects.isError}
					isNarrowing={isNarrowing}
					onRetry={() => void subjects.refetch()}
					onClearFilters={() => setSearchParams(new URLSearchParams(), { replace: true })}
				/>

				{showPreview && (
					<Button variant="ghost" size="sm" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
						{expanded ? t('Show less', 'Thu gọn') : t('Show all subjects', 'Xem tất cả môn học')}
					</Button>
				)}
				{page && page.totalCount > 0 && (!!filter.gradeId || hasOverflow) && (
					<Pagination
						page={page.page}
						pageSize={page.pageSize}
						totalCount={page.totalCount}
						pageSizeOptions={filter.gradeId ? [12, 24, 48] : undefined}
						onPageChange={(next) => updateFilter({ page: next }, false)}
						onPageSizeChange={
							filter.gradeId ? (pageSize) => updateFilter({ pageSize }) : undefined
						}
					/>
				)}
			</section>
			{!filter.search && !!popular.data?.items.length && (
				<section className="space-y-4">
					<h2 className="text-xl font-semibold">
						{t('Most practiced', 'Được luyện tập nhiều')}
					</h2>
					<div className="grid gap-4 xl:grid-cols-2">
						{popular.data.items.map((quiz) => (
							<QuizRow key={quiz.id} quiz={quiz} />
						))}
					</div>
				</section>
			)}
		</div>
	);
}

export default SubjectsOverviewContainer;
