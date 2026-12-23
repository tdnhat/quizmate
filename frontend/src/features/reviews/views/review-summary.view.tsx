import { Star } from '@/shared/icons';
import { Progress } from '@/shared/ui/progress';
import { REVIEWS_MESSAGES } from '../configurations/messages.const';
import type { GetQuizReviewSummaryResponse } from '../models/response/review.response';

export interface ReviewSummaryViewProps {
	summary: GetQuizReviewSummaryResponse;
}

export function ReviewSummaryView({ summary }: ReviewSummaryViewProps) {
	const total = summary.reviewCount;

	return (
		<div className="flex flex-wrap items-center gap-5 md:flex-1 lg:flex-col lg:items-stretch">
			<div className="mx-auto flex flex-col items-center justify-center">
				<div className="font-display text-4xl font-extrabold tabular-nums text-brand-default">
					{total > 0 ? summary.averageRating.toFixed(1) : REVIEWS_MESSAGES.emptyTitle}
				</div>
				<div className="mt-1 flex items-center gap-0.5 text-brand-on-subtle">
					{[1, 2, 3, 4, 5].map((star) => (
						<Star
							key={star}
							className={
								star <= Math.round(summary.averageRating)
									? 'h-4 w-4 fill-current'
									: 'h-4 w-4 text-text-subtle'
							}
							aria-hidden="true"
						/>
					))}
				</div>
				<div className="mt-1 text-sm text-text-secondary">
					{REVIEWS_MESSAGES.reviewCount(total)}
				</div>
			</div>

			<div className="hidden md:block min-w-0 flex-1 basis-40 lg:basis-auto space-y-1.5">
				{[5, 4, 3, 2, 1].map((rating) => {
					const count =
						summary.ratingCounts.find((item) => item.rating === rating)?.count ?? 0;
					const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
					return (
						<div key={rating} className="flex items-center gap-2 text-sm">
							<span className="w-4 text-right font-medium text-text-secondary">
								{rating}
							</span>
							<Star
								className="h-3.5 w-3.5 fill-current text-brand-on-subtle"
								aria-hidden="true"
							/>
							<Progress
								label={REVIEWS_MESSAGES.ratingOptionLabel(rating)}
								value={percentage}
								className="flex-1"
							/>
							<span className="min-w-8 text-right tabular-nums text-text-subtle">
								{count}
							</span>
						</div>
					);
				})}
			</div>
		</div>
	);
}
