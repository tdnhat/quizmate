import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { ArrowRight, Clock, List, TrendingUp } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { QUIZZES_BROWSE_MESSAGES } from '../configurations/messages.const';
import { usePopularQuizzes, useQuizzesList, useRecentQuizzes } from '../hooks/quizzes.queries';
import { QuizGridView } from '../views/quiz-grid.view';

export function QuizzesOverviewContainer() {
	const popular = usePopularQuizzes();
	const recent = useRecentQuizzes();
	const all = useQuizzesList({ isPublic: true, page: 1, pageSize: 6 });

	return (
		<div className="container mx-auto max-w-6xl space-y-10 p-4">
			<PageHeader
				title={QUIZZES_BROWSE_MESSAGES.title}
				subtitle={QUIZZES_BROWSE_MESSAGES.subtitle}
				breadcrumbs={[
					{ label: QUIZZES_BROWSE_MESSAGES.breadcrumbHome, to: APP_ROUTES.home },
					{ label: QUIZZES_BROWSE_MESSAGES.breadcrumbQuizzes },
				]}
			/>

			<section className="space-y-4">
				<h2 className="flex items-center gap-2 text-xl font-bold text-text-primary">
					<TrendingUp className="h-5 w-5 text-danger" aria-hidden="true" />
					<span>{QUIZZES_BROWSE_MESSAGES.popularHeading}</span>
				</h2>
				<QuizGridView
					quizzes={popular.data?.items ?? []}
					isLoading={popular.isLoading}
					isError={popular.isError}
					skeletonCount={3}
					onRetry={() => void popular.refetch()}
				/>
			</section>

			<section className="space-y-4">
				<h2 className="flex items-center gap-2 text-xl font-bold text-text-primary">
					<Clock className="h-5 w-5 text-info" aria-hidden="true" />
					<span>{QUIZZES_BROWSE_MESSAGES.recentHeading}</span>
				</h2>
				<QuizGridView
					quizzes={recent.data?.items ?? []}
					isLoading={recent.isLoading}
					isError={recent.isError}
					skeletonCount={3}
					onRetry={() => void recent.refetch()}
				/>
			</section>

			<section className="space-y-4">
				<div className="flex items-center justify-between">
					<h2 className="flex items-center gap-2 text-xl font-bold text-text-primary">
						<List className="h-5 w-5 text-success" aria-hidden="true" />
						<span>{QUIZZES_BROWSE_MESSAGES.allHeading}</span>
					</h2>
					<Link
						to={APP_ROUTES.quizzesAll}
						className="flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-hover"
					>
						<span>{QUIZZES_BROWSE_MESSAGES.viewAll}</span>
						<ArrowRight className="h-4 w-4" aria-hidden="true" />
					</Link>
				</div>

				<QuizGridView
					quizzes={all.data?.items ?? []}
					isLoading={all.isLoading}
					isError={all.isError}
					skeletonCount={6}
					onRetry={() => void all.refetch()}
				/>

				<div className="flex justify-center pt-2">
					<Button asChild variant="outline" size="sm">
						<Link to={APP_ROUTES.quizzesAll}>{QUIZZES_BROWSE_MESSAGES.viewAll}</Link>
					</Button>
				</div>
			</section>
		</div>
	);
}

export default QuizzesOverviewContainer;
