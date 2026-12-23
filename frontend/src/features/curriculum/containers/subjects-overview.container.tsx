import { useSession } from '@/shared/auth/use-session';
import { activePersona } from '@/shared/auth/permissions';
import { Link } from 'react-router-dom';
import { localize as t } from '@/lib/language';
import { Button } from '@/shared/ui/button';
import { usePopularQuizzes } from '@/features/quizzes';
import { QuizRow } from '@/features/discover';
import { LoadError } from '@/shared/ui/load-error';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';

import { Pagination } from '@/shared/ui/pagination';
import { ListToolbar } from '@/shared/ui/list-toolbar';
import { CatalogPage } from '@/shared/ui/catalog-page';
import { SUBJECTS_BROWSE_MESSAGES } from '../configurations/messages.const';
import { useCurriculumOptions, useSubjects } from '../hooks/curriculum.queries';
import {
	isSubjectsFilterNarrowing,
	parseSubjectsFilter,
	parsePositiveInt,
	type SubjectsFilterState,
	toListSubjectsRequest,
	toSubjectsSearchParams,
} from '../models/view/subjects-filter.model';
import { SubjectGridView } from '../views/subject-grid.view';

const ALL_GRADES_PAGE_SIZE = 100;

export function SubjectsOverviewContainer() {
	const [searchParams, setSearchParams] = useSearchParams();
	const { user, isAuthenticated } = useSession();
	const persona = user && activePersona(user);
	const grade = persona === 'Student' ? user?.studentProfile?.gradeId : undefined;
	const filter = useMemo(() => {
		const parsed = parseSubjectsFilter(searchParams);
		return grade && !searchParams.has('gradeId') && !searchParams.has('subjectSlug')
			? { ...parsed, gradeId: grade }
			: parsed;
	}, [searchParams, grade]);
	const author = persona === 'Teacher' || persona === 'Admin';
	const request = useMemo(() => toListSubjectsRequest(filter), [filter]);
	const isNarrowing = isSubjectsFilterNarrowing(filter);
	const requestedCurriculum = parsePositiveInt(searchParams.get('curriculumId'));
	const { curriculums, curriculumId, grades, options } =
		useCurriculumOptions(requestedCurriculum);
	const stage = searchParams.get('stage') || '';

	const queryRequest = filter.gradeId
		? { ...request, curriculumId: curriculumId ?? undefined }
		: { ...request, pageSize: ALL_GRADES_PAGE_SIZE, curriculumId: curriculumId ?? undefined };
	const popular = usePopularQuizzes(filter.gradeId);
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
			const params = toSubjectsSearchParams(next);
			if (requestedCurriculum) params.set('curriculumId', String(requestedCurriculum));
			if (stage && patch.gradeId === undefined && next.gradeId) params.set('stage', stage);
			if (!next.gradeId) params.set('gradeId', 'all');
			setSearchParams(params, { replace: patch.search !== undefined });
		},
		[filter, setSearchParams, requestedCurriculum, stage],
	);
	const page = subjects.data;
	const [expanded, setExpanded] = useState(false);
	const hasOverflow =
		!filter.gradeId &&
		Boolean(page && page.totalCount > ALL_GRADES_PAGE_SIZE) &&
		!subjects.isError;
	const showPreview = !isNarrowing && !hasOverflow && !!page && page.items.length > 6;
	const counts = new Map<number, number>();
	if (
		!filter.gradeId &&
		!subjects.isError &&
		!subjects.isPlaceholderData &&
		page?.page === 1 &&
		page.items.length === page.totalCount
	) {
		for (const subject of page.items)
			counts.set(subject.gradeId, (counts.get(subject.gradeId) ?? 0) + 1);
	}
	const totalPages = page ? Math.max(1, Math.ceil(page.totalCount / page.pageSize)) : 1;
	const isOutOfRangePage = Boolean(page && !subjects.isError && filter.page > totalPages);
	useEffect(() => {
		if (!isOutOfRangePage) return;
		const next = new URLSearchParams(searchParams);
		next.set('page', String(totalPages));
		setSearchParams(next, { replace: true });
	}, [searchParams, isOutOfRangePage, setSearchParams, totalPages]);

	return (
		<CatalogPage
			back={isAuthenticated ? APP_ROUTES.home : APP_ROUTES.landing}
			title={t('Subject catalog', 'Danh mục môn học')}
			actions={
				<Link
					className="type-small font-semibold text-brand-default"
					to={APP_ROUTES.quizzesAll}
				>
					{t('All quizzes', 'Tất cả bộ đề')}
				</Link>
			}
		>
			<section className="space-y-3 rounded-container border bg-surface p-4">
				{curriculums.isError && (
					<LoadError mode="inline" onRetry={() => void curriculums.refetch()} />
				)}
				{grades.isError && (
					<LoadError mode="inline" onRetry={() => void grades.refetch()} />
				)}
				<ListToolbar
					inline
					searchLabel={SUBJECTS_BROWSE_MESSAGES.searchAriaLabel}
					search={filter.search}
					fields={[
						{
							key: 'curriculum',
							label: t('Curriculum', 'Chương trình'),
							value: String(curriculumId ?? ''),
							options: Object.fromEntries(
								(curriculums.data ?? [])
									.filter((c) => c.isActive)
									.map((c) => [c.id, c.code]),
							),
						},
						{
							key: 'stage',
							label: t('Stage', 'Cấp học'),
							value:
								options.find((g) => g.id === filter.gradeId)?.educationStage ??
								stage,
							options: {
								'': t('All stages', 'Tất cả cấp học'),
								...Object.fromEntries(
									options.map((g) => [
										g.educationStage,
										(
											{
												Primary: t('Primary', 'Tiểu học'),
												LowerSecondary: t('Lower secondary', 'THCS'),
												UpperSecondary: t('Upper secondary', 'THPT'),
												HigherEd: t('Higher education', 'Đại học'),
												Professional: t('Professional', 'Chuyên nghiệp'),
											} as Record<string, string>
										)[g.educationStage] ?? g.educationStage,
									]),
								),
							},
						},
						{
							key: 'gradeId',
							label: t('Grade', 'Khối lớp'),
							value: filter.gradeId?.toString() ?? '',
							options: {
								'': t('All grades', 'Tất cả khối lớp'),
								...Object.fromEntries(options.map((g) => [g.id, g.name])),
							},
						},
					]}
					onChange={(key, value) => {
						if (key === 'curriculum' || key === 'stage') {
							const next = new URLSearchParams(searchParams);
							next.delete('page');
							if (key === 'curriculum') {
								next.set('curriculumId', value);
								next.delete('stage');
								next.set('gradeId', 'all');
							} else {
								if (value) next.set('stage', value);
								else next.delete('stage');
								next.set(
									'gradeId',
									String(
										options.find((g) => g.educationStage === value)?.id ??
											'all',
									),
								);
							}
							setSearchParams(next);
						} else if (key === 'gradeId')
							updateFilter({ gradeId: Number(value) || undefined });
						else updateFilter({ search: value });
					}}
					onClear={() => setSearchParams({ gradeId: 'all' })}
				/>
				{counts.size > 0 && (
					<div className="flex flex-wrap gap-2">
						{options
							.filter((g) => counts.has(g.id))
							.map((g) => (
								<Button
									key={g.id}
									variant="outline"
									size="sm"
									onClick={() => updateFilter({ gradeId: g.id })}
								>
									{g.name} ({counts.get(g.id)})
								</Button>
							))}
					</div>
				)}
			</section>
			<section className="space-y-3">
				<h2 className="sr-only">{SUBJECTS_BROWSE_MESSAGES.title}</h2>
				{hasOverflow && (
					<div
						role="status"
						className="rounded-lg border border-border-default bg-surface px-4 py-3 text-sm text-text-secondary"
					>
						{SUBJECTS_BROWSE_MESSAGES.allGradesTooManyBanner}
					</div>
				)}

				<SubjectGridView
					studioActions={author}
					subjects={
						showPreview && !expanded
							? (page?.items.slice(0, 6) ?? [])
							: (page?.items ?? [])
					}
					isLoading={curriculums.isLoading || subjects.isLoading || isOutOfRangePage}
					isError={subjects.isError}
					isNarrowing={isNarrowing}
					onRetry={() => void subjects.refetch()}
					onClearFilters={() => setSearchParams({ gradeId: 'all' }, { replace: true })}
				/>

				{showPreview && (
					<Button
						variant="secondary"
						size="sm"
						aria-expanded={expanded}
						onClick={() => setExpanded(!expanded)}
					>
						{expanded
							? t('Show less', 'Thu gọn')
							: t('Show all subjects', 'Xem tất cả môn học')}
					</Button>
				)}
				{page && page.totalCount > 0 && (!!filter.gradeId || hasOverflow) && (
					<Pagination
						page={page.page}
						pageSize={page.pageSize}
						totalCount={page.totalCount}
						pageSizeOptions={filter.gradeId ? [12, 24, 48] : undefined}
						onPageChange={(next) => updateFilter({ page: next }, false)}
						onPageSizeChange={
							filter.gradeId ? (pageSize) => updateFilter({ pageSize }) : undefined
						}
					/>
				)}
			</section>
			{author && (
				<section className="flex flex-wrap items-center justify-between gap-3 rounded-container border border-brand bg-brand-subtle p-4">
					<div>
						<h2 className="font-semibold">
							{t(
								'Create a quiz for your subject?',
								'Biên soạn đề thi riêng cho môn học của bạn?',
							)}
						</h2>
						<p className="mt-1 text-sm text-text-subtle">
							{t(
								'Build a quiz and plan its question matrix.',
								'Mở QuizMate Studio để soạn câu hỏi và xây dựng ma trận đề thi.',
							)}
						</p>
					</div>
					<Button asChild size="sm">
						<Link to={APP_ROUTES.quizCreate}>
							{t('Create in Studio', 'Tạo bài mới trong Studio')} ↗
						</Link>
					</Button>
				</section>
			)}
			{!filter.search && !!popular.data?.items.length && (
				<details className="space-y-4">
					<summary className="cursor-pointer font-semibold text-brand-strong">
						{t('Most practiced', 'Được luyện tập nhiều')}
					</summary>

					<div className="grid gap-4 xl:grid-cols-2">
						{popular.data.items.map((quiz) => (
							<QuizRow key={quiz.id} quiz={quiz} />
						))}
					</div>
				</details>
			)}
		</CatalogPage>
	);
}

export default SubjectsOverviewContainer;
