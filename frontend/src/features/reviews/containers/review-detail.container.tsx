import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { formatDateTime } from '@/lib/format';
import { isApiError, getApiErrorMessage } from '@/shared/api/api-error';
import { PageHeader } from '@/shared/ui/page-header';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { REVIEWS_MESSAGES as M } from '../configurations/messages.const';
import { useReviewDetail } from '../hooks/reviews.queries';
export default function ReviewDetailContainer() {
	const params = useParams();
	const quizId = parseEntityId(params.quizId) ?? 0;
	const reviewId = parseEntityId(params.reviewId) ?? 0;
	const q = useReviewDetail(quizId, reviewId);
	const review = q.data;
	const missing =
		!quizId ||
		!reviewId ||
		(isApiError(q.error) && [403, 404].includes(q.error.status)) ||
		(!!review && (review.id !== reviewId || review.quizId !== quizId));
	return (
		<div className="page-reading space-y-5">
			<PageHeader
				title={M.detail}
				breadcrumbs={[
					{ label: UI_MESSAGES.breadcrumb.quizzes, to: APP_ROUTES.quizzes },
					{ label: M.detail },
				]}
			/>
			{missing ? (
				<p role="alert">{M.missing}</p>
			) : q.isError ? (
				<LoadError
					mode="inline"
					message={getApiErrorMessage(q.error)}
					onRetry={() => void q.refetch()}
				/>
			) : !review ? (
				<Skeleton className="h-32" />
			) : (
				<article className="space-y-3 break-words">
					<h2 className="text-lg font-semibold">{review.authorDisplayName}</h2>
					<p className="text-sm text-text-secondary">
						{M.ratingOptionLabel(review.rating)} · {formatDateTime(review.createdAt)}
					</p>
					{review.comment && <p className="whitespace-pre-wrap">{review.comment}</p>}
				</article>
			)}
			<Link
				className="underline"
				to={quizId ? APP_ROUTES.quizDetail(quizId) : APP_ROUTES.quizzesAll}
			>
				{quizId ? M.back : M.browse}
			</Link>
		</div>
	);
}
