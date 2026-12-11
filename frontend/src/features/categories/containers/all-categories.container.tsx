import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '@/shared/ui/breadcrumb';
import { SearchBox } from '@/shared/ui/search-box';
import { CATEGORIES_BROWSE_MESSAGES } from '../configurations/messages.const';
import { useAllCategories } from '../hooks/categories.queries';
import { CategoryGridView } from '../views/category-grid.view';

export function AllCategoriesContainer() {
	const [search, setSearch] = useState('');
	const { data: categories = [], isLoading, isError, refetch } = useAllCategories();

	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);

	const filtered = useMemo(() => {
		const term = search.trim().toLowerCase();
		if (!term) return categories;
		return categories.filter(
			(cat) =>
				cat.name.toLowerCase().includes(term) ||
				cat.description.toLowerCase().includes(term),
		);
	}, [categories, search]);

	return (
		<div className="container mx-auto max-w-6xl space-y-6 p-4">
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
							<BreadcrumbLink asChild>
								<Link to={APP_ROUTES.categories}>
									{CATEGORIES_BROWSE_MESSAGES.breadcrumbCategories}
								</Link>
							</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator />
						<BreadcrumbItem>
							<BreadcrumbPage>
								{CATEGORIES_BROWSE_MESSAGES.breadcrumbAll}
							</BreadcrumbPage>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>

				<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
					<div>
						<h1 className="text-2xl font-bold text-brand">
							{CATEGORIES_BROWSE_MESSAGES.allTitle}
						</h1>
						<p className="text-text-secondary">{CATEGORIES_BROWSE_MESSAGES.subtitle}</p>
					</div>

					<SearchBox
						value={search}
						onChange={setSearch}
						placeholder={CATEGORIES_BROWSE_MESSAGES.searchPlaceholder}
						ariaLabel={CATEGORIES_BROWSE_MESSAGES.searchAriaLabel}
						className="w-full sm:w-72"
					/>
				</div>
			</div>

			<CategoryGridView
				categories={filtered}
				isLoading={isLoading}
				isError={isError}
				isNarrowing={search.trim().length > 0}
				skeletonCount={9}
				onRetry={() => void refetch()}
				onClearFilters={() => setSearch('')}
			/>
		</div>
	);
}

export default AllCategoriesContainer;
