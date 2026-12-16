import { LoadError } from '@/shared/ui/load-error';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { localize } from '@/lib/language';
import { useCurriculumOptions, gradeLabel, subjectLabel, useSubjects } from '@/features/curriculum';
import type { QuizDifficulty } from '@/shared/types/enums';
import { Pagination } from '@/shared/ui/pagination';
import { ListToolbar } from '@/shared/ui/list-toolbar';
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
	const { curriculumId, curriculums, grades, options } = useCurriculumOptions();
	const subjectsQuery = useSubjects({
		...SUBJECT_OPTIONS_REQUEST,
		curriculumId: curriculumId ?? undefined,
		gradeId: filter.gradeId,
	}, !!curriculumId);

	const updateFilter = useCallback(
		(patch: Partial<QuizzesFilterState>, resetPage = true) => {
			const next: QuizzesFilterState = {
				...filter,
				...patch,
				page: resetPage ? 1 : (patch.page ?? filter.page),
			};
			setSearchParams(toQuizzesSearchParams(next), { replace: patch.search !== undefined });
		},
		[filter, setSearchParams],
	);

	const clearFilters = useCallback(() => {
		setSearchParams(new URLSearchParams(), { replace: true });
	}, [setSearchParams]);

	const quizzesPage = quizzesQuery.data;

	return (
		<div className="page-data space-y-6">
			<PageHeader
				title={QUIZZES_BROWSE_MESSAGES.allTitle}
				subtitle={QUIZZES_BROWSE_MESSAGES.subtitle}
				breadcrumbs={[
					{ label: QUIZZES_BROWSE_MESSAGES.breadcrumbHome, to: APP_ROUTES.home },
					{ label: QUIZZES_BROWSE_MESSAGES.breadcrumbQuizzes, to: APP_ROUTES.quizzes },
					{ label: QUIZZES_BROWSE_MESSAGES.breadcrumbAll },
				]}
			/>

			{curriculums.isError && <LoadError mode="inline" onRetry={() => void curriculums.refetch()} />}
			{grades.isError && <LoadError mode="inline" onRetry={() => void grades.refetch()} />}
			{subjectsQuery.isError && (
				<LoadError mode="inline" onRetry={() => void subjectsQuery.refetch()} />
			)}
			<ListToolbar
				searchLabel={QUIZZES_BROWSE_MESSAGES.searchAriaLabel}
				search={filter.search}
				fields={[
					{
						key: 'gradeId', label: localize('Grade', 'Lớp'), value: String(filter.gradeId ?? ''),
						options: {
							'': localize('All grades', 'Tất cả các lớp'),
							...Object.fromEntries(options.map((grade) => [grade.id, gradeLabel(grade.name)])),
						},
					},
					{
						key: 'subjectSlug', label: QUIZZES_BROWSE_MESSAGES.subjectLabel, value: filter.subjectSlug || '',
						options: {
							'': QUIZZES_BROWSE_MESSAGES.subjectAll,
							...Object.fromEntries((subjectsQuery.data?.items ?? []).map((subject) => [
								subject.slug,
								subjectLabel(subject.name, subject.gradeName, !filter.gradeId),
							])),
						},
					},
					{
						key: 'difficulty', label: QUIZZES_BROWSE_MESSAGES.difficultyLabel, value: filter.difficulty ?? '',
						options: {
							'': QUIZZES_BROWSE_MESSAGES.difficultyAll,
							Beginner: QUIZZES_BROWSE_MESSAGES.difficultyBeginner,
							Intermediate: QUIZZES_BROWSE_MESSAGES.difficultyIntermediate,
							Advanced: QUIZZES_BROWSE_MESSAGES.difficultyAdvanced,
						},
					},
					{
						key: 'sort', label: QUIZZES_BROWSE_MESSAGES.sortLabel, value: filter.sort,
						options: {
							newest: QUIZZES_BROWSE_MESSAGES.sortNewest,
							popular: QUIZZES_BROWSE_MESSAGES.sortPopular,
							rating: QUIZZES_BROWSE_MESSAGES.sortRating,
						},
					},
				]}
				onChange={(key, value) => {
					if (key === 'sort') updateFilter({ sort: value as QuizzesSortOption });
					else if (key === 'difficulty') updateFilter({ difficulty: value ? value as QuizDifficulty : undefined });
					else if (key === 'gradeId') updateFilter({ gradeId: Number(value) || undefined, subjectSlug: '' });
					else if (key === 'subjectSlug') updateFilter({ subjectSlug: value });
					else updateFilter({ search: value });
				}}
				onClear={clearFilters}
			/>

			<QuizGridView
				heading="h2"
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
