import { gradeLabel, subjectLabel } from '../utils/subject-display-name.utility';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { lazy, Suspense, useState, useCallback, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import type { QuizDifficulty } from '@/shared/types/enums';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Pagination } from '@/shared/ui/pagination';
import { ListToolbar } from '@/shared/ui/list-toolbar';
import { Skeleton } from '@/shared/ui/skeleton';
import { PageHeader } from '@/shared/ui/page-header';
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
import { BrowseQuizCardContainer } from '@/features/quizzes';

const PersonalTopics = lazy(() =>
	import('@/features/curriculum-management').then((m) => ({ default: m.TopicsDialogContainer })),
);
export function SubjectDetailContainer() {
	const { user } = useSession();
	const [open, setOpen] = useState(false);
	const canManage = user && (isAdmin(user) || hasRole(user, 'Teacher'));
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
			setSearchParams(toSubjectQuizzesSearchParams(next), { replace: patch.search !== undefined });
		},
		[filter, setSearchParams],
	);

	const clearFilters = useCallback(() => {
		setSearchParams(new URLSearchParams(), { replace: true });
	}, [setSearchParams]);

	if (subjectQuery.isError) {
		return (
			<div className="page-data">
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
		<div className="page-data space-y-6">
			<PageHeader
				actions={
					canManage && subject ? (
						<Button variant="outline" onClick={() => setOpen(true)}>
							{SUBJECT_DETAIL_MESSAGES.myTopics}
						</Button>
					) : undefined
				}
				title={subject ? subjectLabel(subject.name, subject.gradeName, false) : undefined}
				eyebrow={gradeLabel(subject?.gradeName)}
				subtitle={subject?.description || undefined}
				isLoading={subjectQuery.isLoading}
				breadcrumbs={[
					{ label: SUBJECTS_BROWSE_MESSAGES.breadcrumbHome, to: APP_ROUTES.home },
					{ label: SUBJECTS_BROWSE_MESSAGES.breadcrumbSubjects, to: APP_ROUTES.subjects },
					{ label: subject ? subjectLabel(subject.name, subject.gradeName, false) : slug },
				]}
			/>

			{open && canManage && user && subject && (
				<Suspense fallback={<Skeleton className="h-12 w-full" />}>
					<PersonalTopics ownerId={user.id} subject={subject} onOpenChange={setOpen} />
				</Suspense>
			)}
			{topicsQuery.isError && (
				<LoadError mode="inline" onRetry={() => void topicsQuery.refetch()} />
			)}
			{topics.length > 0 && (
				<SegmentedControl
					label={SUBJECT_DETAIL_MESSAGES.topicsLabel}
					size="sm"
					value={String(filter.topicId ?? 'all')}
					onValueChange={(value) =>
						updateFilter({ topicId: value === 'all' ? undefined : Number(value) })
					}
					items={[
						{ value: 'all', label: SUBJECT_DETAIL_MESSAGES.topicAll },
						...topics.map((topic) => ({ value: String(topic.id), label: topic.name })),
					]}
				/>
			)}

			<ListToolbar
				searchLabel={SUBJECT_DETAIL_MESSAGES.searchAriaLabel}
				search={filter.search}
				fields={[
					{
						key: 'difficulty', label: SUBJECT_DETAIL_MESSAGES.difficultyLabel, value: filter.difficulty ?? '',
						options: {
							'': SUBJECT_DETAIL_MESSAGES.difficultyAll,
							Beginner: SUBJECT_DETAIL_MESSAGES.difficultyBeginner,
							Intermediate: SUBJECT_DETAIL_MESSAGES.difficultyIntermediate,
							Advanced: SUBJECT_DETAIL_MESSAGES.difficultyAdvanced,
						},
					},
					{
						key: 'sort', label: SUBJECT_DETAIL_MESSAGES.sortLabel, value: filter.sort,
						options: {
							newest: SUBJECT_DETAIL_MESSAGES.sortNewest,
							popular: SUBJECT_DETAIL_MESSAGES.sortPopular,
							rating: SUBJECT_DETAIL_MESSAGES.sortRating,
						},
					},
				]}
				onChange={(key, value) => {
					if (key === 'sort') updateFilter({ sort: value as SubjectQuizSort });
					else if (key === 'difficulty') updateFilter({ difficulty: value ? value as QuizDifficulty : undefined });
					else updateFilter({ search: value });
				}}
				onClear={clearFilters}
			/>

			{quizzesQuery.isError ? (
				<LoadError
					mode="inline"
					title={SUBJECT_DETAIL_MESSAGES.loadErrorTitle}
					message={SUBJECT_DETAIL_MESSAGES.loadErrorMessage}
					onRetry={() => void quizzesQuery.refetch()}
				/>
			) : quizzesQuery.isLoading ? (
				<div className="quiz-grid">
					{Array.from({ length: 6 }).map((_, idx) => (
						<Skeleton key={idx} className="aspect-video w-full rounded-2xl pb-32 box-content" />
					))}
				</div>
			) : quizzes.length === 0 ? (
				isNarrowing ? (
					<EmptyState
						heading="h2"
						variant="no-results"
						title={SUBJECT_DETAIL_MESSAGES.emptyNoResultsTitle}
						description={SUBJECT_DETAIL_MESSAGES.emptyNoResultsDescription}
						onClearFilters={clearFilters}
					/>
				) : (
					<EmptyState
						heading="h2"
						variant="none-yet"
						title={SUBJECT_DETAIL_MESSAGES.emptyNoneTitle}
						description={SUBJECT_DETAIL_MESSAGES.emptyNoneDescription}
						action={
							canManage
								? {
										to: APP_ROUTES.quizCreate,
										label: SUBJECT_DETAIL_MESSAGES.createQuiz,
									}
								: {
										to: APP_ROUTES.subjects,
										label: SUBJECT_DETAIL_MESSAGES.otherSubjects,
									}
						}
					/>
				)
			) : (
				<div className="quiz-grid">
					{quizzes.map((quiz) => (
						<BrowseQuizCardContainer heading="h2" key={quiz.id} quiz={quiz} />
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
