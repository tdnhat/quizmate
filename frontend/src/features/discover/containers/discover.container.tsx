import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { SubjectGridView } from '@/features/curriculum';
import { JoinCodeForm } from '@/shared/ui/join-code-form';
import { PageHeader } from '@/shared/ui/page-header';
import { DISCOVER_MESSAGES } from '../configurations/messages.const';
import { useDiscoverSubjects, useRecommendedQuizzes } from '../hooks/discover.queries';
import { DiscoverQuizzesView } from '../views/discover-quizzes.view';
import { DiscoverSectionHeaderView } from '../views/discover-section-header.view';

export function DiscoverContainer() {
	const navigate = useNavigate();
	const subjectsQuery = useDiscoverSubjects();
	const quizzesQuery = useRecommendedQuizzes();

	return (
		<div className="mx-auto flex max-w-6xl flex-col gap-8 p-4">
			<div className="space-y-4">
				<PageHeader title={DISCOVER_MESSAGES.title} subtitle={DISCOVER_MESSAGES.subtitle} />

				<div className="md:hidden">
					<JoinCodeForm
						className="w-full"
						onJoin={(code) => navigate(APP_ROUTES.joinSession(code))}
					/>
				</div>
			</div>

			<section className="space-y-4">
				<DiscoverSectionHeaderView
					title={DISCOVER_MESSAGES.subjectsTitle}
					subtitle={DISCOVER_MESSAGES.subjectsSubtitle}
					viewAllTo={APP_ROUTES.subjects}
				/>
				<SubjectGridView
					subjects={subjectsQuery.data ?? []}
					isLoading={subjectsQuery.isLoading}
					isError={subjectsQuery.isError}
					skeletonCount={6}
					onRetry={() => void subjectsQuery.refetch()}
				/>
			</section>

			<section className="space-y-4">
				<DiscoverSectionHeaderView
					title={DISCOVER_MESSAGES.recommendedTitle}
					subtitle={DISCOVER_MESSAGES.recommendedSubtitle}
					viewAllTo={APP_ROUTES.quizzes}
				/>
				<DiscoverQuizzesView
					quizzes={quizzesQuery.data?.items ?? []}
					isLoading={quizzesQuery.isLoading}
					isError={quizzesQuery.isError}
					onRetry={() => void quizzesQuery.refetch()}
				/>
			</section>
		</div>
	);
}

export default DiscoverContainer;
