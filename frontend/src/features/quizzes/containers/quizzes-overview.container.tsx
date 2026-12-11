import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { ArrowRight, Clock, List, TrendingUp } from '@/shared/icons';
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '@/shared/ui/breadcrumb';
import { Button } from '@/shared/ui/button';
import { QUIZZES_BROWSE_MESSAGES } from '../configurations/messages.const';
import { usePopularQuizzes, useQuizzesList, useRecentQuizzes } from '../hooks/quizzes.queries';
import { QuizGridView } from '../views/quiz-grid.view';

export function QuizzesOverviewContainer() {
	const popular = usePopularQuizzes();
	const recent = useRecentQuizzes();
	const all = useQuizzesList({ isPublic: true, page: 1, pageSize: 6 });

	return (
		<div className="container mx-auto max-w-6xl space-y-10 p-4">
			<div className="space-y-2">
				<Breadcrumb>
					<BreadcrumbList>
						<BreadcrumbItem>
							<BreadcrumbLink asChild>
								<Link to={APP_ROUTES.home}>
									{QUIZZES_BROWSE_MESSAGES.breadcrumbHome}
								</Link>
							</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbPage>
								{QUIZZES_BROWSE_MESSAGES.breadcrumbQuizzes}
							</BreadcrumbPage>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>

				<h1 className="text-2xl font-bold text-brand">{QUIZZES_BROWSE_MESSAGES.title}</h1>
				<p className="text-text-secondary">{QUIZZES_BROWSE_MESSAGES.subtitle}</p>
			</div>

			<section className="space-y-4">
				<h2 className="flex items-center gap-2 text-xl font-bold text-brand">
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
				<h2 className="flex items-center gap-2 text-xl font-bold text-brand">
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
					<h2 className="flex items-center gap-2 text-xl font-bold text-brand">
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
