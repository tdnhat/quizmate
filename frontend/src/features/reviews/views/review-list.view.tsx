import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { formatDate } from '@/lib/format';
import { Pencil, Star, Trash2 } from '@/shared/icons';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { RowActions } from '@/shared/ui/row-actions';
import { Skeleton } from '@/shared/ui/skeleton';
import { REVIEWS_MESSAGES } from '../configurations/messages.const';
import type { QuizReviewResponse } from '../models/response/review.response';

export interface ReviewListViewProps {
	reviews: QuizReviewResponse[];
	currentUserId?: number;
	isLoading: boolean;
	isError: boolean;
	/** Why the list is empty and what the reader can do about it. */
	emptyDescription?: string;
	/** Offered in the empty state when the reader may write the first review. */
	onWriteFirst?: () => void;
	onRetry: () => void;
	onEdit: (review: QuizReviewResponse) => void;
	onDelete: (review: QuizReviewResponse) => void;
}

export function ReviewListView({
	reviews,
	currentUserId,
	isLoading,
	isError,
	emptyDescription = REVIEWS_MESSAGES.emptyDescription,
	onWriteFirst,
	onRetry,
	onEdit,
	onDelete,
}: ReviewListViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={REVIEWS_MESSAGES.loadErrorTitle}
				message={REVIEWS_MESSAGES.loadErrorMessage}
				onRetry={onRetry}
			/>
		);
	}

	if (isLoading) {
		return (
			<div className="space-y-3">
				{Array.from({ length: 3 }).map((_, idx) => (
					<Skeleton key={idx} className="h-24 w-full rounded-lg" />
				))}
			</div>
		);
	}

	if (reviews.length === 0) {
		return (
			<EmptyState
				variant="none-yet"
				layout="inline"
				title={REVIEWS_MESSAGES.emptyTitle}
				description={emptyDescription}
				action={
					onWriteFirst
						? { label: REVIEWS_MESSAGES.writeReviewButton, onClick: onWriteFirst }
						: undefined
				}
			/>
		);
	}

	return (
		<div className="space-y-3">
			{reviews.map((review) => {
				const isOwn = currentUserId === review.authorId;
				const initial = (review.authorDisplayName || 'U').charAt(0).toUpperCase();

				return (
					<div
						key={review.id}
						className="rounded-container border bg-surface-default p-5 wrap-anywhere"
					>
						<div className="flex items-start justify-between gap-3">
							<div className="flex items-center gap-3">
								<Avatar className="h-9 w-9">
									<AvatarImage
										src={review.authorAvatarUrl || undefined}
										alt={review.authorDisplayName}
									/>
									<AvatarFallback className="bg-brand-subtle text-xs font-semibold text-brand">
										{initial}
									</AvatarFallback>
								</Avatar>

								<div>
									<div className="text-sm font-semibold text-text-primary">
										{review.authorDisplayName}
									</div>
									<div className="flex items-center gap-2">
										<div className="flex items-center gap-0.5 text-brand-on-subtle">
											{[1, 2, 3, 4, 5].map((star) => (
												<Star
													key={star}
													className={
														star <= review.rating
															? 'h-3.5 w-3.5 fill-current'
															: 'h-3.5 w-3.5 text-text-muted'
													}
													aria-hidden="true"
												/>
											))}
										</div>
										<span className="text-xs text-text-muted">
											{formatDate(review.createdAt)}
										</span>
									</div>
								</div>
							</div>

							{isOwn && (
								<RowActions
									ariaLabel={REVIEWS_MESSAGES.rowActionsAriaLabel(
										review.authorDisplayName,
									)}
									items={[
										{
											key: 'edit',
											label: REVIEWS_MESSAGES.editAction,
											icon: Pencil,
											onSelect: () => onEdit(review),
										},
										{
											key: 'delete',
											label: REVIEWS_MESSAGES.deleteAction,
											icon: Trash2,
											tone: 'danger',
											onSelect: () => onDelete(review),
										},
									]}
								/>
							)}
						</div>

						<Link
							to={APP_ROUTES.quizReview(review.quizId, review.id)}
							className="mt-2 inline-block text-sm underline"
						>
							{REVIEWS_MESSAGES.open}
						</Link>
						{review.comment && (
							<p className="mt-2.5 whitespace-pre-wrap break-words text-sm text-text-secondary">
								{review.comment}
							</p>
						)}
					</div>
				);
			})}
		</div>
	);
}
