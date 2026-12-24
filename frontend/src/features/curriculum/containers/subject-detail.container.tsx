import { localize as t } from '@/lib/language';
import { subjectLabel } from '../utils/subject-display-name.utility';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { lazy, Suspense, useState, useCallback, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import type { QuizDifficulty } from '@/shared/types/enums';

import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Pagination } from '@/shared/ui/pagination';
import { ListToolbar } from '@/shared/ui/list-toolbar';
import { Skeleton } from '@/shared/ui/skeleton';
import { CatalogPage } from '@/shared/ui/catalog-page';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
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
import { CatalogCard, QuizCoverView } from '@/features/quizzes';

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
	const topics = useMemo(() => topicsQuery.data ?? [], [topicsQuery.data]);
	const hasParentGroups = useMemo(
		() => topics.some((topic) => Boolean(topic.parentTopicName?.trim())),
		[topics],
	);
	const topicGroups = useMemo(() => {
		const groups = new Map<string, typeof topics>();
		for (const topic of topics) {
			const groupKey = topic.parentTopicName?.trim() ?? '';
			const list = groups.get(groupKey);
			if (list) list.push(topic);
			else groups.set(groupKey, [topic]);
		}
		return [...groups.entries()];
	}, [topics]);

	const updateFilter = useCallback(
		(patch: Partial<SubjectQuizzesFilterState>, resetPage = true) => {
			const next: SubjectQuizzesFilterState = {
				...filter,
				...patch,
				page: resetPage ? 1 : (patch.page ?? filter.page),
			};
			setSearchParams(toSubjectQuizzesSearchParams(next), {
				replace: patch.search !== undefined,
			});
		},
		[filter, setSearchParams],
	);

	const clearFilters = useCallback(() => {
		setSearchParams(new URLSearchParams(), { replace: true });
	}, [setSearchParams]);

	if (subjectQuery.isError) {
		return (
			<CatalogPage
				title={slug}
				back={APP_ROUTES.subjects}
				backLabel={SUBJECTS_BROWSE_MESSAGES.breadcrumbSubjects}
			>
				<LoadError
					mode="page"
					title={SUBJECT_DETAIL_MESSAGES.notFoundTitle}
					message={SUBJECT_DETAIL_MESSAGES.notFoundMessage}
					onRetry={() => void subjectQuery.refetch()}
				/>
			</CatalogPage>
		);
	}

	const subject = subjectQuery.data;
	const quizzesPage = quizzesQuery.data;
	const quizzes = quizzesPage?.items ?? [];

	const title = subject ? subjectLabel(subject.name, subject.gradeName) : slug;
	return (
		<CatalogPage
			title={title}
			back={APP_ROUTES.subjects}
			backLabel={SUBJECTS_BROWSE_MESSAGES.breadcrumbSubjects}
			actions={
				canManage && subject ? (
					<Button variant="outline" onClick={() => setOpen(true)}>
						{SUBJECT_DETAIL_MESSAGES.myTopics}
					</Button>
				) : undefined
			}
		>
			{subject ? (
				<section className="relative isolate flex min-h-32 flex-col justify-center gap-2 overflow-hidden rounded-(--radius-hero) bg-brand-strong p-5 text-text-on-brand md:min-h-44 md:p-8">
					<QuizCoverView
						illustrated
						quiz={{
							id: subject.id,
							subjectName: subject.name,
							subjectSlug: subject.slug,
							primaryTopicName: null,
							thumbnail: null,
						}}
					/>
					<div className="absolute inset-0 bg-linear-to-r from-brand-on-subtle/95 via-brand-on-subtle/75 to-brand-on-subtle/15" />
					{subject.gradeName && (
						<p className="relative self-start rounded-full border border-text-on-brand/25 bg-surface-default/20 px-3 py-1 type-caption text-text-on-brand backdrop-blur-sm">
							{subject.gradeName}
						</p>
					)}
					<h1 className="relative type-h1">{title}</h1>
					<p className="relative type-small">
						{SUBJECTS_BROWSE_MESSAGES.topicCountLabel(subject.topicCount)}{' '}
						{subject.publicQuizCount != null &&
							' · ' + subject.publicQuizCount + ' ' + t('quizzes', 'bộ đề')}
					</p>
				</section>
			) : (
				<Skeleton className="h-44" />
			)}
			{open && canManage && user && subject && (
				<Suspense fallback={<Skeleton className="h-12 w-full" />}>
					<PersonalTopics ownerId={user.id} subject={subject} onOpenChange={setOpen} />
				</Suspense>
			)}
			{topicsQuery.isError && (
				<LoadError mode="inline" onRetry={() => void topicsQuery.refetch()} />
			)}
			<div
				className={
					topics.length
						? 'grid items-start gap-5 lg:grid-cols-[minmax(14rem,30%)_minmax(0,1fr)]'
						: ''
				}
			>
				{topics.length > 0 && (
					<aside className="min-w-0">
						<div className="md:hidden">
							<SelectField
								aria-label={SUBJECT_DETAIL_MESSAGES.topicsLabel}
								value={String(filter.topicId ?? '')}
								onChange={(value) =>
									updateFilter({ topicId: Number(value) || undefined })
								}
							>
								<SelectOption value="">
									{SUBJECT_DETAIL_MESSAGES.topicAll}
								</SelectOption>
								{topics.map((topic) => (
									<SelectOption key={topic.id} value={topic.id}>
										{topic.name}
									</SelectOption>
								))}
							</SelectField>
						</div>
						<div className="hidden flex-wrap gap-2 md:flex lg:hidden">
							{[
								{ id: undefined, name: SUBJECT_DETAIL_MESSAGES.topicAll },
								...topics,
							].map((topic) => (
								<button
									key={topic.id ?? 'all'}
									type="button"
									className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-border-default bg-surface-default px-3.5 py-2 text-start type-small font-semibold wrap-anywhere aria-pressed:border-brand-default aria-pressed:bg-brand-subtle aria-pressed:text-brand-on-subtle"
									aria-pressed={filter.topicId === topic.id}
									onClick={() => updateFilter({ topicId: topic.id })}
								>
									{topic.name}
								</button>
							))}
						</div>
						<div className="hidden gap-2 rounded-container border border-border-subtle bg-surface p-4 lg:grid">
							<h2 className="mb-1 type-h3">{SUBJECT_DETAIL_MESSAGES.topicsLabel}</h2>
							<button
								type="button"
								className="flex min-h-10 items-center justify-between gap-2 rounded-control border border-border-default px-3 py-2.5 text-start font-semibold wrap-anywhere aria-pressed:border-brand-default aria-pressed:bg-brand-subtle"
								aria-pressed={filter.topicId === undefined}
								onClick={() => updateFilter({ topicId: undefined })}
							>
								{SUBJECT_DETAIL_MESSAGES.topicAll}
								<span aria-hidden="true">›</span>
							</button>
							{hasParentGroups
								? topicGroups.map(([groupName, groupTopics]) => (
										<div
											key={groupName || 'ungrouped'}
											className="mt-2 grid gap-1.5"
										>
											{groupName && (
												<p className="px-1 type-caption text-text-muted">
													{groupName}
												</p>
											)}
											{groupTopics.map((topic) => (
												<button
													key={topic.id}
													type="button"
													className="flex min-h-10 items-center justify-between gap-2 rounded-control border border-border-default px-3 py-2.5 text-start font-semibold wrap-anywhere aria-pressed:border-brand-default aria-pressed:bg-brand-subtle"
													aria-pressed={filter.topicId === topic.id}
													onClick={() =>
														updateFilter({ topicId: topic.id })
													}
												>
													{topic.name}
													<span aria-hidden="true">›</span>
												</button>
											))}
										</div>
									))
								: topics.map((topic) => (
										<button
											key={topic.id}
											type="button"
											className="flex min-h-10 items-center justify-between gap-2 rounded-control border border-border-default px-3 py-2.5 text-start font-semibold wrap-anywhere aria-pressed:border-brand-default aria-pressed:bg-brand-subtle"
											aria-pressed={filter.topicId === topic.id}
											onClick={() => updateFilter({ topicId: topic.id })}
										>
											{topic.name}
											<span aria-hidden="true">›</span>
										</button>
									))}
						</div>
					</aside>
				)}
				<section className="min-w-0 space-y-4">
					<h2 className="sr-only">
						{t('Practice quizzes', 'Đề luyện')} ·{' '}
						{topics.find((x) => x.id === filter.topicId)?.name ??
							SUBJECT_DETAIL_MESSAGES.topicAll}
					</h2>
					<details open={!!filter.search || !!filter.difficulty}>
						<summary className="cursor-pointer type-small text-brand-default">
							{t('Search and filters', 'Tìm kiếm và lọc')}
						</summary>
						<ListToolbar
							searchLabel={SUBJECT_DETAIL_MESSAGES.searchAriaLabel}
							search={filter.search}
							fields={[
								{
									key: 'difficulty',
									label: SUBJECT_DETAIL_MESSAGES.difficultyLabel,
									value: filter.difficulty ?? '',
									options: {
										'': SUBJECT_DETAIL_MESSAGES.difficultyAll,
										Beginner: SUBJECT_DETAIL_MESSAGES.difficultyBeginner,
										Intermediate:
											SUBJECT_DETAIL_MESSAGES.difficultyIntermediate,
										Advanced: SUBJECT_DETAIL_MESSAGES.difficultyAdvanced,
									},
								},
								{
									key: 'sort',
									label: SUBJECT_DETAIL_MESSAGES.sortLabel,
									value: filter.sort,
									options: {
										newest: SUBJECT_DETAIL_MESSAGES.sortNewest,
										popular: SUBJECT_DETAIL_MESSAGES.sortPopular,
										rating: SUBJECT_DETAIL_MESSAGES.sortRating,
									},
								},
							]}
							onChange={(key, value) => {
								if (key === 'sort')
									updateFilter({ sort: value as SubjectQuizSort });
								else if (key === 'difficulty')
									updateFilter({
										difficulty: value ? (value as QuizDifficulty) : undefined,
									});
								else updateFilter({ search: value });
							}}
							onClear={clearFilters}
						/>
					</details>

					{quizzesQuery.isError ? (
						<LoadError
							mode="inline"
							title={SUBJECT_DETAIL_MESSAGES.loadErrorTitle}
							message={SUBJECT_DETAIL_MESSAGES.loadErrorMessage}
							onRetry={() => void quizzesQuery.refetch()}
						/>
					) : quizzesQuery.isLoading ? (
						<div className="grid gap-4 md:grid-cols-2">
							{Array.from({ length: 6 }).map((_, idx) => (
								<Skeleton
									key={idx}
									className="aspect-video w-full rounded-2xl pb-32 box-content"
								/>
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
						<div className="grid gap-4 md:grid-cols-2">
							{quizzes.map((quiz) => (
								<CatalogCard compact key={quiz.id} quiz={quiz} />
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
				</section>
			</div>
		</CatalogPage>
	);
}

export default SubjectDetailContainer;
