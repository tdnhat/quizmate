import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import {
	GradeNavigationView,
	subjectLabel,
	useCurriculumOptions,
	useSubjects,
} from '@/features/curriculum';
import { localize } from '@/lib/language';
import { useSession } from '@/shared/auth/use-session';
import { ArrowRight, BookOpen, Search } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { LoadError } from '@/shared/ui/load-error';
import { PageHeader } from '@/shared/ui/page-header';
import { Skeleton } from '@/shared/ui/skeleton';
import { QUIZZES_BROWSE_MESSAGES as M } from '../configurations/messages.const';
import { usePopularQuizzes, useQuizzesList } from '../hooks/quizzes.queries';
import { parseQuizzesFilter, toQuizzesSearchParams } from '../models/view/quizzes-filter.model';
import { QuizGridView } from '../views/quiz-grid.view';

export function QuizzesOverviewContainer() {
	const { user } = useSession();
	const navigate = useNavigate();
	const [params, setParams] = useSearchParams();
	const { curriculumId, curriculums, grades, options } = useCurriculumOptions();
	const profileGrade = options.find((g) => g.id === user?.studentProfile?.gradeId)?.id;
	const gradeId = params.has('gradeId') ? parseQuizzesFilter(params).gradeId : profileGrade;
	const subjects = useSubjects(
		{
			curriculumId: curriculumId ?? undefined,
			gradeId,
			page: 1,
			pageSize: 8,
			discover: !gradeId,
		},
		!!curriculumId,
	);
	const popular = usePopularQuizzes(gradeId);
	const latest = useQuizzesList({
		isPublic: true,
		gradeId,
		sortBy: 'createdAt',
		isDescending: true,
		page: 1,
		pageSize: 12,
	});
	const featured = (popular.data?.items ?? []).filter((quiz) => quiz.completions > 0).slice(0, 4);
	const shown = new Set(featured.map((quiz) => quiz.id));
	const recent = (latest.data?.items ?? []).filter((quiz) => !shown.has(quiz.id)).slice(0, 8);
	const failure = [curriculums, grades, subjects].find((query) => query.isError);
	const subjectParams = gradeId ? '?gradeId=' + gradeId : '';

	function browse(search = '', subjectSlug = '', sort: 'newest' | 'popular' = 'newest') {
		const query = toQuizzesSearchParams({
			gradeId,
			search,
			subjectSlug,
			sort,
			page: 1,
			pageSize: 12,
		});
		return APP_ROUTES.quizzesAll + (query.size ? '?' + query.toString() : '');
	}

	return (
		<div className="page-data space-y-8">
			<PageHeader
				title={M.title}
				breadcrumbs={[
					{ label: M.breadcrumbHome, to: APP_ROUTES.home },
					{ label: M.breadcrumbQuizzes },
				]}
			/>
			<div className="space-y-5 rounded-2xl border border-border-default bg-surface-default p-4 sm:p-6">
				<form
					role="search"
					className="flex items-center gap-2"
					onSubmit={(event) => {
						event.preventDefault();
						navigate(
							browse(String(new FormData(event.currentTarget).get('search') ?? '')),
						);
					}}
				>
					<Input
						type="search"
						name="search"
						className="h-12 min-w-0 flex-1"
						aria-label={M.searchAriaLabel}
						placeholder={localize('Search quizzes', 'Tìm bài tập')}
					/>
					<Button type="submit" className="h-12" aria-label={M.searchAriaLabel}>
						<Search className="size-5" aria-hidden="true" />
						<span className="hidden sm:inline">{localize('Search', 'Tìm kiếm')}</span>
					</Button>
				</form>
				<GradeNavigationView
					grades={options}
					selected={gradeId}
					onSelect={(id) => setParams({ gradeId: id ? String(id) : 'all' })}
				/>
			</div>
			<section className="space-y-3">
				<div className="flex items-center justify-between gap-3">
					<h2 className="type-h2">{localize('Subjects', 'Môn học')}</h2>
					<Button asChild variant="ghost">
						<Link to={APP_ROUTES.subjects + subjectParams}>
							{M.viewAll} <ArrowRight aria-hidden="true" className="size-4" />
						</Link>
					</Button>
				</div>
				{failure ? (
					<LoadError mode="inline" onRetry={() => void failure.refetch()} />
				) : curriculums.isLoading || subjects.isLoading ? (
					<Skeleton className="h-16 w-full" />
				) : subjects.data?.items.length ? (
					<div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
						{subjects.data.items.map((subject, index) => (
							<Link
								key={subject.id}
								to={browse('', subject.slug)}
								className="flex min-w-0 items-center gap-3 rounded-xl border border-border-default bg-surface-default p-3 font-semibold hover:border-brand-default focus-visible:ring-2 focus-visible:ring-focus-ring"
							>
								<BookOpen
									aria-hidden="true"
									className={
										'size-5 shrink-0 ' +
										[
											'text-brand-strong',
											'text-warning',
											'text-success',
											'text-text-subtle',
										][index % 4]
									}
								/>
								<span className="min-w-0 [overflow-wrap:anywhere]">
									{subjectLabel(subject.name, subject.gradeName, !gradeId)}
								</span>
							</Link>
						))}
					</div>
				) : (
					<p className="text-text-subtle">
						{localize('No subjects available.', 'Chưa có môn học cho lớp này.')}
					</p>
				)}
			</section>
			{popular.isError && <LoadError mode="inline" onRetry={() => void popular.refetch()} />}
			{featured.length > 0 && (
				<section className="space-y-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h2 className="type-h2">{M.popularHeading}</h2>
						<Button asChild variant="ghost">
							<Link to={browse('', '', 'popular')}>{M.viewAll}</Link>
						</Button>
					</div>
					<QuizGridView quizzes={featured} />
				</section>
			)}
			{(latest.isError || latest.isLoading || recent.length > 0 || !featured.length) && (
				<section className="space-y-4">
					<h2 className="type-h2">{M.recentHeading}</h2>
					<QuizGridView
						quizzes={recent}
						isLoading={latest.isLoading}
						isError={latest.isError}
						isNarrowing={!!gradeId}
						onClearFilters={() => setParams({ gradeId: 'all' })}
						onRetry={() => void latest.refetch()}
					/>
				</section>
			)}
			<div className="flex justify-center">
				<Button asChild variant="outline">
					<Link to={browse()}>
						{M.allTitle} <ArrowRight className="size-4" aria-hidden="true" />
					</Link>
				</Button>
			</div>
		</div>
	);
}

export default QuizzesOverviewContainer;
