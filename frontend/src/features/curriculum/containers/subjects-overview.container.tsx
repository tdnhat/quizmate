import { useCallback, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { Crown, List } from '@/shared/icons';
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '@/shared/ui/breadcrumb';
import { Pagination } from '@/shared/ui/pagination';
import { SearchBox } from '@/shared/ui/search-box';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/shared/ui/select';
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

const FEATURED_FILTER = { isFeatured: true, page: 1, pageSize: 6 } as const;

export function SubjectsOverviewContainer() {
	const [searchParams, setSearchParams] = useSearchParams();
	const filter = useMemo(() => parseSubjectsFilter(searchParams), [searchParams]);
	const request = useMemo(() => toListSubjectsRequest(filter), [filter]);
	const isNarrowing = isSubjectsFilterNarrowing(filter);

	const featured = useSubjects(FEATURED_FILTER);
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
			setSearchParams(toSubjectsSearchParams(next), { replace: true });
		},
		[filter, setSearchParams],
	);

	const featuredSubjects = featured.data?.items ?? [];
	const page = subjects.data;

	return (
		<div className="container mx-auto max-w-6xl space-y-10 p-4">
			<div className="space-y-2">
				<Breadcrumb>
					<BreadcrumbList>
						<BreadcrumbItem>
							<BreadcrumbLink asChild>
								<Link to={APP_ROUTES.home}>
									{SUBJECTS_BROWSE_MESSAGES.breadcrumbHome}
								</Link>
							</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbPage>{SUBJECTS_BROWSE_MESSAGES.breadcrumbSubjects}</BreadcrumbPage>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
				<h1 className="text-2xl font-bold text-brand">{SUBJECTS_BROWSE_MESSAGES.title}</h1>
				<p className="text-text-secondary">{SUBJECTS_BROWSE_MESSAGES.subtitle}</p>
			</div>

			{(featured.isLoading || featured.isError || featuredSubjects.length > 0) && (
				<section className="space-y-4">
					<h2 className="flex items-center gap-2 text-xl font-bold text-brand">
						<Crown className="h-5 w-5 text-warning" aria-hidden="true" />
						<span>{SUBJECTS_BROWSE_MESSAGES.featuredHeading}</span>
					</h2>
					<SubjectGridView
						subjects={featuredSubjects}
						isLoading={featured.isLoading}
						isError={featured.isError}
						skeletonCount={3}
						onRetry={() => void featured.refetch()}
					/>
				</section>
			)}

			<section className="space-y-4">
				<h2 className="flex items-center gap-2 text-xl font-bold text-brand">
					<List className="h-5 w-5 text-success" aria-hidden="true" />
					<span>{SUBJECTS_BROWSE_MESSAGES.allHeading}</span>
				</h2>

				<div className="flex flex-col gap-3 rounded-lg border border-border-default bg-surface p-4 sm:flex-row sm:items-center">
					<SearchBox
						value={filter.search}
						onChange={(search) => updateFilter({ search })}
						placeholder={SUBJECTS_BROWSE_MESSAGES.searchPlaceholder}
						ariaLabel={SUBJECTS_BROWSE_MESSAGES.searchAriaLabel}
						className="flex-1 sm:max-w-sm"
					/>
					<Select
						value={filter.curriculumId ? String(filter.curriculumId) : 'all'}
						onValueChange={(value) =>
							updateFilter({
								curriculumId: value === 'all' ? undefined : Number(value),
								gradeId: undefined,
							})
						}
					>
						<SelectTrigger
							className="w-full sm:w-48"
							aria-label={SUBJECTS_BROWSE_MESSAGES.curriculumLabel}
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">{SUBJECTS_BROWSE_MESSAGES.curriculumAll}</SelectItem>
							{(curriculums.data ?? []).map((curriculum) => (
								<SelectItem key={curriculum.id} value={String(curriculum.id)}>
									{curriculum.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Select
						value={filter.gradeId ? String(filter.gradeId) : 'all'}
						onValueChange={(value) =>
							updateFilter({ gradeId: value === 'all' ? undefined : Number(value) })
						}
						disabled={!filter.curriculumId}
					>
						<SelectTrigger
							className="w-full sm:w-40"
							aria-label={SUBJECTS_BROWSE_MESSAGES.gradeLabel}
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">{SUBJECTS_BROWSE_MESSAGES.gradeAll}</SelectItem>
							{(grades.data ?? []).map((grade) => (
								<SelectItem key={grade.id} value={String(grade.id)}>
									{grade.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				<SubjectGridView
					subjects={page?.items ?? []}
					isLoading={subjects.isLoading}
					isError={subjects.isError}
					isNarrowing={isNarrowing}
					onRetry={() => void subjects.refetch()}
					onClearFilters={() => setSearchParams(new URLSearchParams(), { replace: true })}
				/>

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
