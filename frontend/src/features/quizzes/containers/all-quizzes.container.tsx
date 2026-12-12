import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { useSubjects } from '@/features/curriculum';
import type { QuizDifficulty } from '@/shared/types/enums';
import { Pagination } from '@/shared/ui/pagination';
import { SearchBox } from '@/shared/ui/search-box';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';
import { PageHeader } from '@/shared/ui/page-header';
import { QUIZZES_BROWSE_MESSAGES } from '../configurations/messages.const';
import { useQuizzesList } from '../hooks/quizzes.queries';
import {
	isQuizzesNarrowing,
	parseQuizzesFilter,
	type QuizzesFilterState,
	type QuizzesSortOption,
	toQuizzesRequest,
	toQuizzesSearchParams,
} from '../models/view/quizzes-filter.model';
import { QuizGridView } from '../views/quiz-grid.view';

const SUBJECT_OPTIONS_REQUEST = { page: 1, pageSize: 100 } as const;

export function AllQuizzesContainer() {
	const [searchParams, setSearchParams] = useSearchParams();

	const filter = useMemo(() => parseQuizzesFilter(searchParams), [searchParams]);
	const requestFilter = useMemo(() => toQuizzesRequest(filter), [filter]);
	const isNarrowing = useMemo(() => isQuizzesNarrowing(filter), [filter]);

	const quizzesQuery = useQuizzesList(requestFilter);
	const subjectsQuery = useSubjects(SUBJECT_OPTIONS_REQUEST);

	const updateFilter = useCallback(
		(patch: Partial<QuizzesFilterState>, resetPage = true) => {
			const next: QuizzesFilterState = {
				...filter,
				...patch,
				page: resetPage ? 1 : (patch.page ?? filter.page),
			};
			setSearchParams(toQuizzesSearchParams(next), { replace: true });
		},
		[filter, setSearchParams],
	);

	const clearFilters = useCallback(() => {
		setSearchParams(new URLSearchParams(), { replace: true });
	}, [setSearchParams]);

	const quizzesPage = quizzesQuery.data;

	return (
		<div className="container mx-auto max-w-6xl space-y-6 p-4">
			<PageHeader
				title={QUIZZES_BROWSE_MESSAGES.allTitle}
				subtitle={QUIZZES_BROWSE_MESSAGES.subtitle}
				breadcrumbs={[
					{ label: QUIZZES_BROWSE_MESSAGES.breadcrumbHome, to: APP_ROUTES.home },
					{ label: QUIZZES_BROWSE_MESSAGES.breadcrumbQuizzes, to: APP_ROUTES.quizzes },
					{ label: QUIZZES_BROWSE_MESSAGES.breadcrumbAll },
				]}
			/>

			<div className="flex flex-col gap-3 rounded-lg border border-border-default bg-surface p-4 lg:flex-row lg:items-center lg:justify-between">
				<SearchBox
					value={filter.search}
					onChange={(search) => updateFilter({ search })}
					placeholder={QUIZZES_BROWSE_MESSAGES.searchPlaceholder}
					ariaLabel={QUIZZES_BROWSE_MESSAGES.searchAriaLabel}
					className="flex-1 lg:max-w-sm"
				/>

				<div className="flex flex-wrap items-center gap-3">
					<Select
						value={filter.subjectSlug || 'all'}
						onValueChange={(value) =>
							updateFilter({ subjectSlug: value === 'all' ? '' : value })
						}
					>
						<SelectTrigger
							className="w-full sm:w-44"
							aria-label={QUIZZES_BROWSE_MESSAGES.subjectLabel}
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">
								{QUIZZES_BROWSE_MESSAGES.subjectAll}
							</SelectItem>
							{(subjectsQuery.data?.items ?? []).map((subject) => (
								<SelectItem key={subject.id} value={subject.slug}>
									{subject.gradeName
										? `${subject.name} · ${subject.gradeName}`
										: subject.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>

					<Select
						value={filter.difficulty ?? 'all'}
						onValueChange={(value) =>
							updateFilter({
								difficulty: value === 'all' ? undefined : (value as QuizDifficulty),
							})
						}
					>
						<SelectTrigger
							className="w-full sm:w-44"
							aria-label={QUIZZES_BROWSE_MESSAGES.difficultyLabel}
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">
								{QUIZZES_BROWSE_MESSAGES.difficultyAll}
							</SelectItem>
							<SelectItem value="Beginner">
								{QUIZZES_BROWSE_MESSAGES.difficultyBeginner}
							</SelectItem>
							<SelectItem value="Intermediate">
								{QUIZZES_BROWSE_MESSAGES.difficultyIntermediate}
							</SelectItem>
							<SelectItem value="Advanced">
								{QUIZZES_BROWSE_MESSAGES.difficultyAdvanced}
							</SelectItem>
						</SelectContent>
					</Select>

					<Select
						value={filter.sort}
						onValueChange={(value) =>
							updateFilter({ sort: value as QuizzesSortOption })
						}
					>
						<SelectTrigger
							className="w-full sm:w-40"
							aria-label={QUIZZES_BROWSE_MESSAGES.sortLabel}
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="newest">
								{QUIZZES_BROWSE_MESSAGES.sortNewest}
							</SelectItem>
							<SelectItem value="popular">
								{QUIZZES_BROWSE_MESSAGES.sortPopular}
							</SelectItem>
							<SelectItem value="rating">
								{QUIZZES_BROWSE_MESSAGES.sortRating}
							</SelectItem>
						</SelectContent>
					</Select>
				</div>
			</div>

			<QuizGridView
				quizzes={quizzesPage?.items ?? []}
				isLoading={quizzesQuery.isLoading}
				isError={quizzesQuery.isError}
				isNarrowing={isNarrowing}
				skeletonCount={9}
				onRetry={() => void quizzesQuery.refetch()}
				onClearFilters={clearFilters}
			/>

			{quizzesPage && (
				<Pagination
					page={quizzesPage.page}
					pageSize={quizzesPage.pageSize}
					totalCount={quizzesPage.totalCount}
					pageSizeOptions={[12, 24, 48]}
					onPageChange={(page) => updateFilter({ page }, false)}
					onPageSizeChange={(pageSize) => updateFilter({ pageSize })}
				/>
			)}
		</div>
	);
}

export default AllQuizzesContainer;
