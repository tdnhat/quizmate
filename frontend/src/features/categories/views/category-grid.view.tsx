import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { CATEGORIES_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { CategoryResponse } from '../models/response/category.response';
import { CategoryCardView } from './category-card.view';

export interface CategoryGridViewProps {
	categories: CategoryResponse[];
	isLoading?: boolean;
	isError?: boolean;
	isNarrowing?: boolean;
	skeletonCount?: number;
	onRetry?: () => void;
	onClearFilters?: () => void;
}

export function CategoryGridView({
	categories,
	isLoading = false,
	isError = false,
	isNarrowing = false,
	skeletonCount = 6,
	onRetry,
	onClearFilters,
}: CategoryGridViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={CATEGORIES_BROWSE_MESSAGES.loadErrorTitle}
				message={CATEGORIES_BROWSE_MESSAGES.loadErrorMessage}
				onRetry={onRetry}
			/>
		);
	}

	if (isLoading) {
		return (
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{Array.from({ length: skeletonCount }).map((_, idx) => (
					<Skeleton key={idx} className="h-32 w-full rounded-xl" />
				))}
			</div>
		);
	}

	if (categories.length === 0) {
		return isNarrowing ? (
			<EmptyState
				variant="no-results"
				title={CATEGORIES_BROWSE_MESSAGES.emptyNoResultsTitle}
				description={CATEGORIES_BROWSE_MESSAGES.emptyNoResultsDescription}
				onClearFilters={onClearFilters}
			/>
		) : (
			<EmptyState
				variant="none-yet"
				title={CATEGORIES_BROWSE_MESSAGES.emptyNoneTitle}
				description={CATEGORIES_BROWSE_MESSAGES.emptyNoneDescription}
			/>
		);
	}

	return (
		<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{categories.map((category) => (
				<CategoryCardView key={category.id} category={category} />
			))}
		</div>
	);
}
