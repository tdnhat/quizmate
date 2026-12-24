import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar';
import { Clock, MessageSquare, Star } from '@/shared/icons';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { formatDateTime } from '@/lib/format';
import { getDetailFailure } from '@/shared/api/api-error';
import { PageHeader } from '@/shared/ui/page-header';
import { DetailError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { REVIEWS_MESSAGES as M } from '../configurations/messages.const';
import { useReviewDetail } from '../hooks/reviews.queries';
export default function ReviewDetailContainer() {
	const params = useParams();
	const quizId = parseEntityId(params.quizId) ?? 0;
	const reviewId = parseEntityId(params.reviewId) ?? 0;
	const q = useReviewDetail(quizId, reviewId);
	const review = q.data;
	const unavailable =
		!quizId ||
		!reviewId ||
		q.isError ||
		(q.isSuccess && (!review || review.id !== reviewId || review.quizId !== quizId));
	const back = quizId
		? { label: M.back, to: APP_ROUTES.quizDetail(quizId) }
		: { label: M.browse, to: APP_ROUTES.quizzesAll };
	return (
		<div className="mx-auto max-w-3xl space-y-6">
			<PageHeader
				title={M.detail}
				breadcrumbs={[
					{
						label: quizId ? M.back : UI_MESSAGES.breadcrumb.quizzes,
						to: quizId ? APP_ROUTES.quizDetail(quizId) : APP_ROUTES.quizzes,
					},
					{ label: M.detail },
				]}
			/>
			{unavailable ? (
				<DetailError
					layout="panel"
					failure={getDetailFailure(q.error)}
					missing={{ title: M.missing, description: M.missingDescription, action: back }}
					onRetry={() => void q.refetch()}
				/>
			) : !review ? (
				<Skeleton className="h-32" />
			) : (
				<article className="space-y-5 rounded-container border border-border-default bg-surface p-4 wrap-anywhere sm:p-8">
					<header className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default pb-4">
						<div className="flex min-w-0 items-center gap-3">
							<Avatar className="size-10">
								{review.authorAvatarUrl && (
									<AvatarImage src={review.authorAvatarUrl} alt="" />
								)}
								<AvatarFallback>
									{review.authorDisplayName
										.trim()
										.split(/\s+/)
										.slice(0, 2)
										.map((part) => part[0])
										.join('')
										.toUpperCase()}
								</AvatarFallback>
							</Avatar>
							<h2 className="font-semibold">{review.authorDisplayName}</h2>
						</div>
						<time
							dateTime={review.createdAt}
							className="flex items-center gap-2 font-mono text-sm tabular-nums text-text-secondary"
						>
							<Clock aria-hidden="true" className="size-4" />
							{formatDateTime(review.createdAt)}
						</time>
					</header>
					<div className="space-y-2">
						<h3 className="text-sm font-semibold">{M.personalRating}</h3>
						<div className="flex flex-wrap items-center justify-between gap-2">
							<span aria-hidden="true" className="flex gap-1">
								{[1, 2, 3, 4, 5].map((star) => (
									<Star
										key={star}
										className={
											star <= review.rating
												? 'size-5 fill-current text-warning'
												: 'size-5 text-text-muted'
										}
									/>
								))}
							</span>
							<span className="rounded-full bg-brand-subtle px-3 py-1 font-mono text-sm font-semibold tabular-nums text-brand-on-subtle">
								{review.rating} / {M.ratingOptionLabel(5)}
							</span>
						</div>
					</div>
					<div className="space-y-2">
						<h3 className="text-sm font-semibold">{M.feedback}</h3>
						{review.comment?.trim() ? (
							<div className="flex items-start gap-3 rounded-control bg-surface-muted p-4">
								<MessageSquare
									aria-hidden="true"
									className="mt-1 size-4 shrink-0"
								/>
								<p className="min-w-0 whitespace-pre-wrap">{review.comment}</p>
							</div>
						) : (
							<div className="flex items-start gap-3 rounded-control border border-dashed border-border-default bg-surface-muted/50 p-4 text-text-muted">
								<MessageSquare
									aria-hidden="true"
									className="mt-1 size-4 shrink-0"
								/>
								<p className="min-w-0 italic">{M.starsOnly}</p>
							</div>
						)}
					</div>
				</article>
			)}
			{!unavailable && (
				<Link
					className="inline-flex min-h-11 items-center rounded-control border border-border-control bg-surface px-4 font-semibold"
					to={back.to}
				>
					{back.label}
				</Link>
			)}
		</div>
	);
}
