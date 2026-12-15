import { LoadError } from '@/shared/ui/load-error';
import { useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { List } from '@/shared/icons';
import { Pagination } from '@/shared/ui/pagination';
import { ListToolbar } from '@/shared/ui/list-toolbar';
import { PageHeader } from '@/shared/ui/page-header';
import { SUBJECTS_BROWSE_MESSAGES } from '../configurations/messages.const';
import { useCurriculums, useGrades, useSubjects } from '../hooks/curriculum.queries';
import {
	isSubjectsFilterNarrowing,
	parseSubjectsFilter,
	type SubjectsFilterState,
	toListSubjectsRequest,
	toSubjectsSearchParams,
} from '../models/view/subjects-filter.model';
import { SubjectGridView } from '../views/subject-grid.view';

export function SubjectsOverviewContainer() {
	const [searchParams, setSearchParams] = useSearchParams();
	const filter = useMemo(() => parseSubjectsFilter(searchParams), [searchParams]);
	const request = useMemo(() => toListSubjectsRequest(filter), [filter]);
	const isNarrowing = isSubjectsFilterNarrowing(filter);
	const subjects = useSubjects(request);
	const curriculums = useCurriculums();
	const grades = useGrades(filter.curriculumId);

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
	type SubjectList = NonNullable<typeof page>['items'];
	const groups = new Map<number, Map<number, SubjectList>>();
	for (const subject of page?.items ?? []) {
		const byGrade = groups.get(subject.curriculumId) ?? new Map<number, SubjectList>();
		const list = byGrade.get(subject.gradeId) ?? [];
		list.push(subject);
		byGrade.set(subject.gradeId, list);
		groups.set(subject.curriculumId, byGrade);
	}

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
				<h2 className="flex items-center gap-2 text-xl font-bold text-text-primary">
					<List className="h-5 w-5 text-success" aria-hidden="true" />
					<span>{SUBJECTS_BROWSE_MESSAGES.allHeading}</span>
				</h2>

				{curriculums.isError && (
					<LoadError mode="inline" onRetry={() => void curriculums.refetch()} />
				)}
				{grades.isError && (
					<LoadError mode="inline" onRetry={() => void grades.refetch()} />
				)}
				<ListToolbar
					searchLabel={SUBJECTS_BROWSE_MESSAGES.searchAriaLabel}
					search={filter.search}
					fields={[
						{
							key: 'curriculumId', label: SUBJECTS_BROWSE_MESSAGES.curriculumLabel,
							value: String(filter.curriculumId ?? ''),
							options: {
								'': SUBJECTS_BROWSE_MESSAGES.curriculumAll,
								...Object.fromEntries((curriculums.data ?? []).map((c) => [c.id, c.name])),
							},
						},
						...(filter.curriculumId ? [{
							key: 'gradeId', label: SUBJECTS_BROWSE_MESSAGES.gradeLabel,
							value: String(filter.gradeId ?? ''),
							options: {
								'': SUBJECTS_BROWSE_MESSAGES.gradeAll,
								...Object.fromEntries((grades.data ?? []).map((g) => [g.id, g.name])),
							},
						}] : []),
					]}
					onChange={(key, value) => {
						if (key === 'curriculumId') updateFilter({ curriculumId: Number(value) || undefined, gradeId: undefined });
						else if (key === 'gradeId') updateFilter({ gradeId: Number(value) || undefined });
						else updateFilter({ search: value });
					}}
					onClear={() => setSearchParams({})}
				/>

				{groups.size > 0 && !subjects.isError ? (
					[...groups].map(([id, byGrade]) => (
						<section key={id} className="space-y-3">
							<h3 className="text-lg font-semibold">
								{curriculums.data?.find((item) => item.id === id)?.name ??
									SUBJECTS_BROWSE_MESSAGES.breadcrumbSubjects}
							</h3>
							{[...byGrade].map(([grade, items], index) => (
								<details
									key={grade}
									open={index === 0 || isNarrowing}
									className="rounded-lg border border-border-default bg-surface"
								>
									<summary className="min-h-12 cursor-pointer rounded-lg px-4 py-3 font-semibold focus-visible:ring-2 focus-visible:ring-focus-ring">
										{items[0].gradeName} ({items.length})
									</summary>
									<div className="p-4 pt-0">
										<SubjectGridView subjects={items} />
									</div>
								</details>
							))}
						</section>
					))
				) : (
					<SubjectGridView
						subjects={page?.items ?? []}
						isLoading={subjects.isLoading}
						isError={subjects.isError}
						isNarrowing={isNarrowing}
						onRetry={() => void subjects.refetch()}
						onClearFilters={() =>
							setSearchParams(new URLSearchParams(), { replace: true })
						}
					/>
				)}

				{page && page.totalCount > 0 && (
					<Pagination
						page={page.page}
						pageSize={page.pageSize}
						totalCount={page.totalCount}
						pageSizeOptions={[12, 24, 48]}
						onPageChange={(next) => updateFilter({ page: next }, false)}
						onPageSizeChange={(pageSize) => updateFilter({ pageSize })}
					/>
				)}
			</section>
		</div>
	);
}

export default SubjectsOverviewContainer;
