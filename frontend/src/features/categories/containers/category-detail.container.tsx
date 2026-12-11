import { useCallback, useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import type { QuizDifficulty } from '@/shared/types/enums';
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '@/shared/ui/breadcrumb';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Pagination } from '@/shared/ui/pagination';
import { SearchBox } from '@/shared/ui/search-box';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/shared/ui/select';
import { Skeleton } from '@/shared/ui/skeleton';
import {
	CATEGORIES_BROWSE_MESSAGES,
	CATEGORY_DETAIL_MESSAGES,
} from '../configurations/messages.const';
import { useCategoryBySlug, useCategoryQuizzes } from '../hooks/categories.queries';
import {
	type CategoryQuizSort,
	type CategoryQuizzesFilterState,
	isCategoryQuizzesNarrowing,
	parseCategoryQuizzesFilter,
	toCategoryQuizzesRequest,
	toCategoryQuizzesSearchParams,
} from '../models/view/category-quizzes-filter.model';
import { CategoryQuizCardView } from '../views/category-quiz-card.view';

export function CategoryDetailContainer() {
	const { slug = '' } = useParams<{ slug: string }>();
	const [searchParams, setSearchParams] = useSearchParams();

	const filter = useMemo(() => parseCategoryQuizzesFilter(searchParams), [searchParams]);
	const requestFilter = useMemo(() => toCategoryQuizzesRequest(filter), [filter]);
	const isNarrowing = useMemo(() => isCategoryQuizzesNarrowing(filter), [filter]);

	const categoryQuery = useCategoryBySlug(slug);
	const quizzesQuery = useCategoryQuizzes(slug, requestFilter);

	const updateFilter = useCallback(
		(patch: Partial<CategoryQuizzesFilterState>, resetPage = true) => {
			const next: CategoryQuizzesFilterState = {
				...filter,
				...patch,
				page: resetPage ? 1 : (patch.page ?? filter.page),
			};
			setSearchParams(toCategoryQuizzesSearchParams(next), { replace: true });
		},
		[filter, setSearchParams],
	);

	const clearFilters = useCallback(() => {
		setSearchParams(new URLSearchParams(), { replace: true });
	}, [setSearchParams]);

	if (categoryQuery.isError) {
		return (
			<div className="container mx-auto max-w-6xl p-4">
				<LoadError
					mode="page"
					title={CATEGORY_DETAIL_MESSAGES.notFoundTitle}
					message={CATEGORY_DETAIL_MESSAGES.notFoundMessage}
					onRetry={() => void categoryQuery.refetch()}
				/>
			</div>
		);
	}

	const category = categoryQuery.data;
	const quizzesPage = quizzesQuery.data;
	const quizzes = quizzesPage?.items ?? [];

	return (
		<div className="container mx-auto max-w-6xl space-y-6 p-4">
			<div className="space-y-2">
				<Breadcrumb>
					<BreadcrumbList>
						<BreadcrumbItem>
							<BreadcrumbLink asChild>
								<Link to={APP_ROUTES.home}>
									{CATEGORIES_BROWSE_MESSAGES.breadcrumbHome}
								</Link>
							</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbLink asChild>
								<Link to={APP_ROUTES.categories}>
									{CATEGORIES_BROWSE_MESSAGES.breadcrumbCategories}
								</Link>
							</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbPage>{category?.name ?? slug}</BreadcrumbPage>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>

				{categoryQuery.isLoading ? (
					<div className="space-y-2">
						<Skeleton className="h-8 w-56" />
						<Skeleton className="h-4 w-96" />
					</div>
				) : (
					<div>
						<h1 className="text-2xl font-bold text-brand">{category?.name}</h1>
						{category?.description && (
							<p className="mt-1 text-text-secondary">{category.description}</p>
						)}
					</div>
				)}
			</div>

			<div className="flex flex-col gap-3 rounded-lg border border-border-default bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
				<SearchBox
					value={filter.search}
					onChange={(search) => updateFilter({ search })}
					placeholder={CATEGORY_DETAIL_MESSAGES.searchPlaceholder}
					ariaLabel={CATEGORY_DETAIL_MESSAGES.searchAriaLabel}
					className="flex-1 sm:max-w-sm"
				/>

				<div className="flex flex-wrap items-center gap-3">
					<Select
						value={filter.difficulty ?? 'all'}
						onValueChange={(value) =>
							updateFilter({
								difficulty:
									value === 'all' ? undefined : (value as QuizDifficulty),
							})
						}
					>
						<SelectTrigger
							className="w-44"
							aria-label={CATEGORY_DETAIL_MESSAGES.difficultyLabel}
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">
								{CATEGORY_DETAIL_MESSAGES.difficultyAll}
							</SelectItem>
							<SelectItem value="Beginner">
								{CATEGORY_DETAIL_MESSAGES.difficultyBeginner}
							</SelectItem>
							<SelectItem value="Intermediate">
								{CATEGORY_DETAIL_MESSAGES.difficultyIntermediate}
							</SelectItem>
							<SelectItem value="Advanced">
								{CATEGORY_DETAIL_MESSAGES.difficultyAdvanced}
							</SelectItem>
						</SelectContent>
					</Select>

					<Select
						value={filter.sort}
						onValueChange={(value) =>
							updateFilter({ sort: value as CategoryQuizSort })
						}
					>
						<SelectTrigger
							className="w-40"
							aria-label={CATEGORY_DETAIL_MESSAGES.sortLabel}
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="newest">
								{CATEGORY_DETAIL_MESSAGES.sortNewest}
							</SelectItem>
							<SelectItem value="popular">
								{CATEGORY_DETAIL_MESSAGES.sortPopular}
							</SelectItem>
							<SelectItem value="rating">
								{CATEGORY_DETAIL_MESSAGES.sortRating}
							</SelectItem>
						</SelectContent>
					</Select>
				</div>
			</div>

			{quizzesQuery.isError ? (
				<LoadError
					mode="inline"
					title={CATEGORY_DETAIL_MESSAGES.loadErrorTitle}
					message={CATEGORY_DETAIL_MESSAGES.loadErrorMessage}
					onRetry={() => void quizzesQuery.refetch()}
				/>
			) : quizzesQuery.isLoading ? (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{Array.from({ length: 6 }).map((_, idx) => (
						<Skeleton key={idx} className="h-64 w-full rounded-xl" />
					))}
				</div>
			) : quizzes.length === 0 ? (
				isNarrowing ? (
					<EmptyState
						variant="no-results"
						title={CATEGORY_DETAIL_MESSAGES.emptyNoResultsTitle}
						description={CATEGORY_DETAIL_MESSAGES.emptyNoResultsDescription}
						onClearFilters={clearFilters}
					/>
				) : (
					<EmptyState
						variant="none-yet"
						title={CATEGORY_DETAIL_MESSAGES.emptyNoneTitle}
						description={CATEGORY_DETAIL_MESSAGES.emptyNoneDescription}
					/>
				)
			) : (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{quizzes.map((quiz) => (
						<CategoryQuizCardView key={quiz.id} quiz={quiz} />
					))}
				</div>
			)}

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

export default CategoryDetailContainer;
