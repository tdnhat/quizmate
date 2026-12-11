import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { Layers } from '@/shared/icons';
import { Card, CardContent } from '@/shared/ui/card';
import { CATEGORIES_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { CategoryResponse } from '../models/response/category.response';

export interface CategoryCardViewProps {
	category: CategoryResponse;
}

export function CategoryCardView({ category }: CategoryCardViewProps) {
	return (
		<Link
			to={APP_ROUTES.categoryDetail(category.slug)}
			className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
		>
			<Card className="h-full overflow-hidden border-border-default bg-surface transition-all hover:border-brand-border hover:shadow-md">
				<CardContent className="flex h-full flex-col justify-between gap-3 p-5">
					<div className="flex items-start justify-between gap-3">
						<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand">
							<Layers className="h-5 w-5" aria-hidden="true" />
						</div>
						<span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-text-secondary">
							{CATEGORIES_BROWSE_MESSAGES.quizCountLabel(category.quizCount)}
						</span>
					</div>

					<div className="space-y-1">
						<h3 className="line-clamp-1 font-semibold text-text-primary transition-colors group-hover:text-brand">
							{category.name}
						</h3>
						{category.description && (
							<p className="line-clamp-2 text-xs text-text-secondary">
								{category.description}
							</p>
						)}
					</div>
				</CardContent>
			</Card>
		</Link>
	);
}
