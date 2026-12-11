import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { ArrowRight, Clock, Crown, List, TrendingUp } from '@/shared/icons';
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '@/shared/ui/breadcrumb';
import { Button } from '@/shared/ui/button';
import { CATEGORIES_BROWSE_MESSAGES } from '../configurations/messages.const';
import {
	useAllCategories,
	useFeaturedCategories,
	usePopularCategories,
	useRecentlyAddedCategories,
} from '../hooks/categories.queries';
import { CategoryGridView } from '../views/category-grid.view';

export function CategoriesOverviewContainer() {
	const featured = useFeaturedCategories();
	const popular = usePopularCategories();
	const recentlyAdded = useRecentlyAddedCategories();
	const all = useAllCategories();

	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);

	return (
		<div className="container mx-auto max-w-6xl space-y-10 p-4">
			<div className="space-y-2">
				<Breadcrumb>
					<BreadcrumbList>
						<BreadcrumbItem>
							<BreadcrumbLink asChild>
								<Link to={APP_ROUTES.home}>
									{CATEGORIES_BROWSE_MESSAGES.breadcrumbHome}
								</Link>
							</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbPage>
								{CATEGORIES_BROWSE_MESSAGES.breadcrumbCategories}
							</BreadcrumbPage>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>

				<h1 className="text-2xl font-bold text-brand">
					{CATEGORIES_BROWSE_MESSAGES.title}
				</h1>
				<p className="text-text-secondary">{CATEGORIES_BROWSE_MESSAGES.subtitle}</p>
			</div>

			<section className="space-y-4">
				<h2 className="flex items-center gap-2 text-xl font-bold text-brand">
					<Crown className="h-5 w-5 text-warning" aria-hidden="true" />
					<span>{CATEGORIES_BROWSE_MESSAGES.featuredHeading}</span>
				</h2>
				<CategoryGridView
					categories={(featured.data ?? []).slice(0, 6)}
					isLoading={featured.isLoading}
					isError={featured.isError}
					skeletonCount={3}
					onRetry={() => void featured.refetch()}
				/>
			</section>

			<section className="space-y-4">
				<h2 className="flex items-center gap-2 text-xl font-bold text-brand">
					<TrendingUp className="h-5 w-5 text-danger" aria-hidden="true" />
					<span>{CATEGORIES_BROWSE_MESSAGES.popularHeading}</span>
				</h2>
				<CategoryGridView
					categories={(popular.data ?? []).slice(0, 6)}
					isLoading={popular.isLoading}
					isError={popular.isError}
					skeletonCount={3}
					onRetry={() => void popular.refetch()}
				/>
			</section>

			<section className="space-y-4">
				<h2 className="flex items-center gap-2 text-xl font-bold text-brand">
					<Clock className="h-5 w-5 text-info" aria-hidden="true" />
					<span>{CATEGORIES_BROWSE_MESSAGES.recentlyAddedHeading}</span>
				</h2>
				<CategoryGridView
					categories={(recentlyAdded.data ?? []).slice(0, 6)}
					isLoading={recentlyAdded.isLoading}
					isError={recentlyAdded.isError}
					skeletonCount={3}
					onRetry={() => void recentlyAdded.refetch()}
				/>
			</section>

			<section className="space-y-4">
				<div className="flex items-center justify-between">
					<h2 className="flex items-center gap-2 text-xl font-bold text-brand">
						<List className="h-5 w-5 text-success" aria-hidden="true" />
						<span>{CATEGORIES_BROWSE_MESSAGES.allHeading}</span>
					</h2>
					<Link
						to={APP_ROUTES.categoriesAll}
						className="flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-hover"
					>
						<span>{CATEGORIES_BROWSE_MESSAGES.viewAll}</span>
						<ArrowRight className="h-4 w-4" aria-hidden="true" />
					</Link>
				</div>

				<CategoryGridView
					categories={(all.data ?? []).slice(0, 6)}
					isLoading={all.isLoading}
					isError={all.isError}
					skeletonCount={6}
					onRetry={() => void all.refetch()}
				/>

				<div className="flex justify-center pt-2">
					<Button asChild variant="outline" size="sm">
						<Link to={APP_ROUTES.categoriesAll}>
							{CATEGORIES_BROWSE_MESSAGES.viewAll}
						</Link>
					</Button>
				</div>
			</section>
		</div>
	);
}

export default CategoriesOverviewContainer;
