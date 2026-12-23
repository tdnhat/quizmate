import { localize as t } from '@/lib/language';
import { useSession } from '@/shared/auth/use-session';
import { activePersona } from '@/shared/auth/permissions';
import { LoadError } from '@/shared/ui/load-error';
import { useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { useCurriculumOptions, subjectLabel, useSubjects } from '@/features/curriculum';
import type { QuizDifficulty } from '@/shared/types/enums';
import { Pagination } from '@/shared/ui/pagination';
import { ListToolbar } from '@/shared/ui/list-toolbar';
import { CatalogPage } from '@/shared/ui/catalog-page';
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

	const { user, isAuthenticated } = useSession();
	const persona = user && activePersona(user);
	const grade = persona === 'Student' ? user?.studentProfile?.gradeId : undefined;
	const filter = useMemo(() => {
		const parsed = parseQuizzesFilter(searchParams);
		return grade && !searchParams.has('gradeId') && !searchParams.has('subjectSlug')
			? { ...parsed, gradeId: grade }
			: parsed;
	}, [searchParams, grade]);
	const requestFilter = useMemo(() => toQuizzesRequest(filter), [filter]);
	const isNarrowing = useMemo(() => isQuizzesNarrowing(filter), [filter]);

	const quizzesQuery = useQuizzesList(requestFilter);
	const { curriculumId, curriculums, grades, options } = useCurriculumOptions();
	const subjectsQuery = useSubjects(
		{
			...SUBJECT_OPTIONS_REQUEST,
			curriculumId: curriculumId ?? undefined,
			gradeId: filter.gradeId,
		},
		!!curriculumId,
	);

	const updateFilter = useCallback(
		(patch: Partial<QuizzesFilterState>, resetPage = true) => {
			const next: QuizzesFilterState = {
				...filter,
				...patch,
				page: resetPage ? 1 : (patch.page ?? filter.page),
			};
			const params = toQuizzesSearchParams(next);
			if (!next.gradeId) params.set('gradeId', 'all');
			setSearchParams(params, { replace: patch.search !== undefined });
		},
		[filter, setSearchParams],
	);

	const clearFilters = useCallback(() => {
		setSearchParams({ gradeId: 'all' }, { replace: true });
	}, [setSearchParams]);

	const quizzesPage = quizzesQuery.data;

	return (
		<CatalogPage
			back={isAuthenticated ? APP_ROUTES.home : APP_ROUTES.landing}
			title={t('All quizzes', 'Tất cả bộ đề')}
			actions={
				<Link
					className="type-small font-semibold text-brand-default"
					to={APP_ROUTES.subjects}
				>
					{t('Subjects', 'Môn học')}
				</Link>
			}
		>
			{curriculums.isError && (
				<LoadError mode="inline" onRetry={() => void curriculums.refetch()} />
			)}
			{grades.isError && <LoadError mode="inline" onRetry={() => void grades.refetch()} />}
			{subjectsQuery.isError && (
				<LoadError mode="inline" onRetry={() => void subjectsQuery.refetch()} />
			)}
			<section className="space-y-4 rounded-container border border-border-default bg-surface p-4">
				<ListToolbar
					inline
					searchLabel={QUIZZES_BROWSE_MESSAGES.searchAriaLabel}
					search={filter.search}
					fields={[
						{
							key: 'gradeId',
							label: t('Grade', 'Khối lớp'),
							value: filter.gradeId?.toString() ?? '',
							options: {
								'': t('All grades', 'Tất cả khối lớp'),
								...Object.fromEntries(options.map((g) => [g.id, g.name])),
							},
						},
						{
							key: 'subjectSlug',
							label: QUIZZES_BROWSE_MESSAGES.subjectLabel,
							value: filter.subjectSlug || '',
							options: {
								'': QUIZZES_BROWSE_MESSAGES.subjectAll,
								...Object.fromEntries(
									(subjectsQuery.data?.items ?? []).map((subject) => [
										subject.slug,
										subjectLabel(
											subject.name,
											subject.gradeName,
											!filter.gradeId,
										),
									]),
								),
							},
						},
						{
							key: 'difficulty',
							label: QUIZZES_BROWSE_MESSAGES.difficultyLabel,
							value: filter.difficulty ?? '',
							options: {
								'': QUIZZES_BROWSE_MESSAGES.difficultyAll,
								Beginner: QUIZZES_BROWSE_MESSAGES.difficultyBeginner,
								Intermediate: QUIZZES_BROWSE_MESSAGES.difficultyIntermediate,
								Advanced: QUIZZES_BROWSE_MESSAGES.difficultyAdvanced,
							},
						},
						{
							key: 'sort',
							label: QUIZZES_BROWSE_MESSAGES.sortLabel,
							value: filter.sort,
							options: {
								newest: QUIZZES_BROWSE_MESSAGES.sortNewest,
								popular: QUIZZES_BROWSE_MESSAGES.sortPopular,
								rating: QUIZZES_BROWSE_MESSAGES.sortRating,
							},
						},
					]}
					onChange={(key, value) => {
						if (key === 'gradeId')
							updateFilter({ gradeId: Number(value) || undefined, subjectSlug: '' });
						else if (key === 'sort') updateFilter({ sort: value as QuizzesSortOption });
						else if (key === 'difficulty')
							updateFilter({
								difficulty: value ? (value as QuizDifficulty) : undefined,
							});
						else if (key === 'subjectSlug') updateFilter({ subjectSlug: value });
						else updateFilter({ search: value });
					}}
					onClear={clearFilters}
				/>
			</section>
			{quizzesPage && (
				<p className="text-right type-small text-text-subtle">
					{quizzesPage.totalCount} {t('quizzes', 'bộ đề')}
				</p>
			)}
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
		</CatalogPage>
	);
}

export default AllQuizzesContainer;
