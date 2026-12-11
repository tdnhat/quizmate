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
import { Button } from '@/shared/ui/button';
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
	SUBJECTS_BROWSE_MESSAGES,
	SUBJECT_DETAIL_MESSAGES,
} from '../configurations/messages.const';
import { useSubjectBySlug, useSubjectQuizzes, useTopics } from '../hooks/curriculum.queries';
import {
	isSubjectQuizzesNarrowing,
	parseSubjectQuizzesFilter,
	type SubjectQuizSort,
	type SubjectQuizzesFilterState,
	toSubjectQuizzesRequest,
	toSubjectQuizzesSearchParams,
} from '../models/view/subject-quizzes-filter.model';
import { SubjectQuizCardView } from '../views/subject-quiz-card.view';

export function SubjectDetailContainer() {
	const { slug = '' } = useParams<{ slug: string }>();
	const [searchParams, setSearchParams] = useSearchParams();

	const filter = useMemo(() => parseSubjectQuizzesFilter(searchParams), [searchParams]);
	const requestFilter = useMemo(() => toSubjectQuizzesRequest(filter), [filter]);
	const isNarrowing = useMemo(() => isSubjectQuizzesNarrowing(filter), [filter]);

	const subjectQuery = useSubjectBySlug(slug);
	const topicsQuery = useTopics(subjectQuery.data?.id);
	const quizzesQuery = useSubjectQuizzes(slug, requestFilter);

	const updateFilter = useCallback(
		(patch: Partial<SubjectQuizzesFilterState>, resetPage = true) => {
			const next: SubjectQuizzesFilterState = {
				...filter,
				...patch,
				page: resetPage ? 1 : (patch.page ?? filter.page),
			};
			setSearchParams(toSubjectQuizzesSearchParams(next), { replace: true });
		},
		[filter, setSearchParams],
	);

	const clearFilters = useCallback(() => {
		setSearchParams(new URLSearchParams(), { replace: true });
	}, [setSearchParams]);

	if (subjectQuery.isError) {
		return (
			<div className="container mx-auto max-w-6xl p-4">
				<LoadError
					mode="page"
					title={SUBJECT_DETAIL_MESSAGES.notFoundTitle}
					message={SUBJECT_DETAIL_MESSAGES.notFoundMessage}
					onRetry={() => void subjectQuery.refetch()}
				/>
			</div>
		);
	}

	const subject = subjectQuery.data;
	const topics = topicsQuery.data ?? [];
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
									{SUBJECTS_BROWSE_MESSAGES.breadcrumbHome}
								</Link>
							</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbLink asChild>
								<Link to={APP_ROUTES.subjects}>
									{SUBJECTS_BROWSE_MESSAGES.breadcrumbSubjects}
								</Link>
							</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbPage>{subject?.name ?? slug}</BreadcrumbPage>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>

				{subjectQuery.isLoading ? (
					<div className="space-y-2">
						<Skeleton className="h-8 w-56" />
						<Skeleton className="h-4 w-96" />
					</div>
				) : (
					<div>
						<p className="text-sm font-medium text-text-muted">{subject?.gradeName}</p>
						<h1 className="text-2xl font-bold text-brand">{subject?.name}</h1>
						{subject?.description && (
							<p className="mt-1 text-text-secondary">{subject.description}</p>
						)}
					</div>
				)}
			</div>

			{topics.length > 0 && (
				<div
					role="group"
					aria-label={SUBJECT_DETAIL_MESSAGES.topicsLabel}
					className="flex flex-wrap gap-2"
				>
					<Button
						type="button"
						size="sm"
						variant={filter.topicId === undefined ? 'default' : 'outline'}
						aria-pressed={filter.topicId === undefined}
						onClick={() => updateFilter({ topicId: undefined })}
					>
						{SUBJECT_DETAIL_MESSAGES.topicAll}
					</Button>
					{topics.map((topic) => (
						<Button
							key={topic.id}
							type="button"
							size="sm"
							variant={filter.topicId === topic.id ? 'default' : 'outline'}
							aria-pressed={filter.topicId === topic.id}
							onClick={() => updateFilter({ topicId: topic.id })}
						>
							{topic.name}
						</Button>
					))}
				</div>
			)}

			<div className="flex flex-col gap-3 rounded-lg border border-border-default bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
				<SearchBox
					value={filter.search}
					onChange={(search) => updateFilter({ search })}
					placeholder={SUBJECT_DETAIL_MESSAGES.searchPlaceholder}
					ariaLabel={SUBJECT_DETAIL_MESSAGES.searchAriaLabel}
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
							aria-label={SUBJECT_DETAIL_MESSAGES.difficultyLabel}
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">
								{SUBJECT_DETAIL_MESSAGES.difficultyAll}
							</SelectItem>
							<SelectItem value="Beginner">
								{SUBJECT_DETAIL_MESSAGES.difficultyBeginner}
							</SelectItem>
							<SelectItem value="Intermediate">
								{SUBJECT_DETAIL_MESSAGES.difficultyIntermediate}
							</SelectItem>
							<SelectItem value="Advanced">
								{SUBJECT_DETAIL_MESSAGES.difficultyAdvanced}
							</SelectItem>
						</SelectContent>
					</Select>

					<Select
						value={filter.sort}
						onValueChange={(value) =>
							updateFilter({ sort: value as SubjectQuizSort })
						}
					>
						<SelectTrigger
							className="w-40"
							aria-label={SUBJECT_DETAIL_MESSAGES.sortLabel}
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="newest">
								{SUBJECT_DETAIL_MESSAGES.sortNewest}
							</SelectItem>
							<SelectItem value="popular">
								{SUBJECT_DETAIL_MESSAGES.sortPopular}
							</SelectItem>
							<SelectItem value="rating">
								{SUBJECT_DETAIL_MESSAGES.sortRating}
							</SelectItem>
						</SelectContent>
					</Select>
				</div>
			</div>

			{quizzesQuery.isError ? (
				<LoadError
					mode="inline"
					title={SUBJECT_DETAIL_MESSAGES.loadErrorTitle}
					message={SUBJECT_DETAIL_MESSAGES.loadErrorMessage}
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
						title={SUBJECT_DETAIL_MESSAGES.emptyNoResultsTitle}
						description={SUBJECT_DETAIL_MESSAGES.emptyNoResultsDescription}
						onClearFilters={clearFilters}
					/>
				) : (
					<EmptyState
						variant="none-yet"
						title={SUBJECT_DETAIL_MESSAGES.emptyNoneTitle}
						description={SUBJECT_DETAIL_MESSAGES.emptyNoneDescription}
					/>
				)
			) : (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{quizzes.map((quiz) => (
						<SubjectQuizCardView key={quiz.id} quiz={quiz} />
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

export default SubjectDetailContainer;
