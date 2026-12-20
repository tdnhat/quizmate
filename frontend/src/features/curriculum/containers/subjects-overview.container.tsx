import { gradeLabel } from '../utils/subject-display-name.utility';
import { LoadError } from '@/shared/ui/load-error';
import { useCallback, useEffect, useMemo } from 'react';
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
	const hasOverflow = !filter.gradeId && Boolean(page && page.totalCount > ALL_GRADES_PAGE_SIZE) && !subjects.isError;
	const totalPages = page ? Math.max(1, Math.ceil(page.totalCount / page.pageSize)) : 1;
	const isOutOfRangePage = Boolean(page && !subjects.isError && filter.page > totalPages);
	const isAllLoaded = Boolean(page && page.page === 1 && page.totalCount <= page.items.length);
	const showGrouped = !filter.gradeId && !hasOverflow && !isOutOfRangePage && isAllLoaded && !subjects.isError;
	const showOverflowFallback = hasOverflow;

	useEffect(() => {
		if (!isOutOfRangePage) return;
		setSearchParams(toSubjectsSearchParams({ ...filter, page: totalPages }), { replace: true });
	}, [filter, isOutOfRangePage, setSearchParams, totalPages]);

	const groups = useMemo(() => {
		type SubjectList = NonNullable<typeof page>['items'];
		const result = new Map<number, SubjectList>();
		if (!showGrouped || !page) return result;
		const gradeOrder = new Map(options.map((grade) => [grade.id, grade.displayOrder]));
		const sorted = [...page.items].sort((a, b) => {
			const orderA = gradeOrder.get(a.gradeId) ?? Number.MAX_SAFE_INTEGER;
			const orderB = gradeOrder.get(b.gradeId) ?? Number.MAX_SAFE_INTEGER;
			if (orderA !== orderB) return orderA - orderB;
			if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder;
			return a.id - b.id;
		});
		for (const subject of sorted) {
			const list = result.get(subject.gradeId) ?? [];
			list.push(subject);
			result.set(subject.gradeId, list);
		}
		return result;
	}, [options, page, showGrouped]);

	return (
		<div className="page-data space-y-10">
			<PageHeader
				title={SUBJECTS_BROWSE_MESSAGES.title}
				subtitle={SUBJECTS_BROWSE_MESSAGES.subtitle}
				breadcrumbs={[
					{ label: SUBJECTS_BROWSE_MESSAGES.breadcrumbHome, to: APP_ROUTES.home },
					{ label: SUBJECTS_BROWSE_MESSAGES.breadcrumbSubjects },
				]}
			/>

			<section className="space-y-4">
				<GradeNavigationView
					grades={options}
					selected={filter.gradeId}
					onSelect={(gradeId) => updateFilter({ gradeId })}
				/>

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

				{showOverflowFallback && (
					<div
						role="status"
						className="rounded-lg border border-border-default bg-surface px-4 py-3 text-sm text-text-secondary"
					>
						{SUBJECTS_BROWSE_MESSAGES.allGradesTooManyBanner}
					</div>
				)}

				{showGrouped && groups.size > 0 ? (
					[...groups].map(([grade, items], index) => (
						<details
							key={grade}
							open={index === 0 || isNarrowing}
							className="rounded-lg border border-border-default bg-surface"
						>
							<summary className="min-h-12 cursor-pointer rounded-lg px-4 py-3 font-semibold focus-visible:ring-2 focus-visible:ring-focus-ring">
								{gradeLabel(items[0].gradeName)} ({items.length})
							</summary>
							<div className="p-4 pt-0">
								<SubjectGridView subjects={items} hideGrade />
							</div>
						</details>
					))
				) : (
					<SubjectGridView
						hideGrade={!!filter.gradeId}
						subjects={page?.items ?? []}
						isLoading={curriculums.isLoading || subjects.isLoading || isOutOfRangePage}
						isError={subjects.isError}
						isNarrowing={isNarrowing}
						onRetry={() => void subjects.refetch()}
						onClearFilters={() =>
							setSearchParams(new URLSearchParams(), { replace: true })
						}
					/>
				)}

				{page && page.totalCount > 0 && !showGrouped && (
					<Pagination
						page={page.page}
						pageSize={page.pageSize}
						totalCount={page.totalCount}
						pageSizeOptions={filter.gradeId ? [12, 24, 48] : undefined}
						onPageChange={(next) => updateFilter({ page: next }, false)}
						onPageSizeChange={filter.gradeId ? (pageSize) => updateFilter({ pageSize }) : undefined}
					/>
				)}
			</section>
		</div>
	);
}

export default SubjectsOverviewContainer;
