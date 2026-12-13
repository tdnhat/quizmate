import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { useSession } from '@/shared/auth/use-session';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { QUIZZES_BROWSE_MESSAGES } from '../configurations/messages.const';
import { usePopularQuizzes, useQuizzesList, useRecentQuizzes } from '../hooks/quizzes.queries';
import type { QuizSummaryResponse } from '../models/response/quiz.response';
import { QuizGridView } from '../views/quiz-grid.view';

export function QuizzesOverviewContainer() {
	const { user } = useSession();
	const grade = user?.studentProfile?.gradeId;

	const popular = usePopularQuizzes();
	const recent = useRecentQuizzes();
	const all = useQuizzesList({ isPublic: true, page: 1, pageSize: 12 });
	const catalogue = all.data?.items ?? [];
	const picked = new Set<number>();
	const sections: { title: string; items: QuizSummaryResponse[] }[] = [];
	function add(title: string, items: QuizSummaryResponse[], limit = 6, collapse = true) {
		const unique = items.filter((item) => !picked.has(item.id));
		if (!unique.length || (collapse && unique.length * 2 < items.length)) return;
		const visible = unique.slice(0, limit);
		visible.forEach((item) => picked.add(item.id));
		sections.push({ title, items: visible });
	}
	if (grade)
		add(
			QUIZZES_BROWSE_MESSAGES.profileHeading,
			catalogue.filter((item) => item.gradeId === grade),
			3,
		);
	if ((all.data?.totalCount ?? 0) >= 12) {
		add(QUIZZES_BROWSE_MESSAGES.popularHeading, popular.data?.items ?? []);
		add(QUIZZES_BROWSE_MESSAGES.recentHeading, recent.data?.items ?? []);
	}
	add(QUIZZES_BROWSE_MESSAGES.allHeading, catalogue, 12, false);

	return (
		<div className="page-data space-y-10">
			<PageHeader
				title={QUIZZES_BROWSE_MESSAGES.title}
				subtitle={QUIZZES_BROWSE_MESSAGES.subtitle}
				breadcrumbs={[
					{ label: QUIZZES_BROWSE_MESSAGES.breadcrumbHome, to: APP_ROUTES.home },
					{ label: QUIZZES_BROWSE_MESSAGES.breadcrumbQuizzes },
				]}
			/>

			{all.isLoading || all.isError || !sections.length ? (
				<QuizGridView
					quizzes={[]}
					isLoading={all.isLoading}
					isError={all.isError}
					onRetry={() => void all.refetch()}
				/>
			) : (
				sections.map((section) => (
					<section key={section.title} className="space-y-4">
						<h2 className="text-xl font-semibold text-text-primary">{section.title}</h2>
						<QuizGridView quizzes={section.items} />
					</section>
				))
			)}
			<div className="flex justify-center pt-2">
				<Button asChild variant="outline" size="sm">
					<Link to={APP_ROUTES.quizzesAll}>{QUIZZES_BROWSE_MESSAGES.viewAll}</Link>
				</Button>
			</div>
		</div>
	);
}

export default QuizzesOverviewContainer;
