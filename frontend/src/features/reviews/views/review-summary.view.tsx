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
		<div className="flex flex-col gap-6 rounded-lg border border-border-subtle bg-surface-subtle p-4 sm:flex-row sm:items-center">
			<div className="flex flex-col items-center justify-center sm:min-w-32">
				<div className="text-3xl font-bold text-text-primary">
					{summary.averageRating.toFixed(1)}
				</div>
				<div className="mt-1 flex items-center gap-0.5 text-warning">
					{[1, 2, 3, 4, 5].map((star) => (
						<Star
							key={star}
							className={
								star <= Math.round(summary.averageRating)
									? 'h-4 w-4 fill-current'
									: 'h-4 w-4 text-text-muted'
							}
							aria-hidden="true"
						/>
					))}
				</div>
				<div className="mt-1 text-xs text-text-secondary">
					{REVIEWS_MESSAGES.reviewCount(total)}
				</div>
			</div>

			<div className="flex-1 space-y-1.5">
				{[5, 4, 3, 2, 1].map((rating) => {
					const count =
						summary.ratingCounts.find((item) => item.rating === rating)?.count ?? 0;
					const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
					return (
						<div key={rating} className="flex items-center gap-2 text-xs">
							<span className="w-4 text-right font-medium text-text-secondary">
								{rating}
							</span>
							<Star
								className="h-3.5 w-3.5 fill-current text-warning"
								aria-hidden="true"
							/>
							<Progress value={percentage} className="h-2 flex-1" />
							<span className="w-8 text-right text-text-muted">{count}</span>
						</div>
					);
				})}
			</div>
		</div>
	);
}
