import { APP_ROUTES } from '@/config/app-routes';
import { CategoryGridView } from '@/features/categories';
import { DISCOVER_MESSAGES } from '../configurations/messages.const';
import { useDiscoverCategories, useRecommendedQuizzes } from '../hooks/discover.queries';
import { DiscoverQuizzesView } from '../views/discover-quizzes.view';
import { DiscoverSectionHeaderView } from '../views/discover-section-header.view';

export function DiscoverContainer() {
	const categoriesQuery = useDiscoverCategories();
	const quizzesQuery = useRecommendedQuizzes();

	return (
		<div className="mx-auto flex max-w-6xl flex-col gap-8 p-4">
			<div>
				<h1 className="text-2xl font-bold text-brand">{DISCOVER_MESSAGES.title}</h1>
				<p className="text-text-secondary">{DISCOVER_MESSAGES.subtitle}</p>
			</div>

			<section className="space-y-4">
				<DiscoverSectionHeaderView
					title={DISCOVER_MESSAGES.categoriesTitle}
					subtitle={DISCOVER_MESSAGES.categoriesSubtitle}
					viewAllTo={APP_ROUTES.categories}
				/>
				<CategoryGridView
					categories={categoriesQuery.data ?? []}
					isLoading={categoriesQuery.isLoading}
					isError={categoriesQuery.isError}
					skeletonCount={6}
					onRetry={() => void categoriesQuery.refetch()}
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
