import { Star } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { PageTopbar } from '@/layouts/app-shell';
import { formatLocalDateTime } from '@/shared/lib/format';
import { Button, Card, LoadError, PageHeader, Skeleton } from '@/shared/ui';
import { useQuizReviewDetailQuery, useQuizReviewSummaryQuery } from './discover.api';

export default function ReviewDetailPage() {
	const { quizId, reviewId } = useParams();
	const { data: summary } = useQuizReviewSummaryQuery(quizId);
	const { data: review, isLoading, isError } = useQuizReviewDetailQuery(quizId, reviewId);

	if (isLoading) {
		return <Skeleton className="h-48 w-full" />;
	}

	if (isError || !review || !quizId) {
		return <LoadError kind="not-found" title="Không tìm thấy đánh giá" />;
	}

	return (
		<div className="space-y-5">
			<PageTopbar
				items={[
					{ label: 'Bộ đề', to: APP_ROUTES.quizzesAll },
					{ label: 'Chi tiết bộ đề', to: APP_ROUTES.quizDetail(quizId) },
					{ label: 'Đánh giá' },
				]}
			/>
			<PageHeader
				title="Đánh giá & phản hồi"
				breadcrumbs={[
					{ label: 'Bộ đề', to: APP_ROUTES.quizzesAll },
					{ label: 'Chi tiết bộ đề', to: APP_ROUTES.quizDetail(quizId) },
					{ label: 'Đánh giá' },
				]}
			/>
			{summary && summary.totalReviews > 0 && (
				<Card className="flex flex-wrap items-center justify-center gap-5 p-6">
					<strong className="type-display text-brand-strong">{summary.averageRating.toFixed(1)}</strong>
					<div>
						<div className="flex gap-1 text-warning-default" aria-hidden="true">
							{[1, 2, 3, 4, 5].map((star) => <Star key={star} className={star <= Math.round(summary.averageRating) ? 'fill-current' : ''} />)}
						</div>
						<p className="text-sm text-text-subtle">{summary.totalReviews} đánh giá</p>
					</div>
				</Card>
			)}
			<Card className="space-y-4 p-6">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<div>
						<p className="font-display text-base font-bold text-text-default">
							{review.displayName ?? review.userName ?? 'Học viên QuizMate'}
						</p>
						<p className="type-caption text-text-muted">{formatLocalDateTime(review.createdAt)}</p>
					</div>
					<span className="inline-flex items-center gap-1.5 rounded-full bg-warning-container px-3 py-1 type-numeric text-sm font-bold text-on-warning-container">
						<Star className="size-4 fill-warning-default text-warning-default" aria-hidden="true" />
						{review.rating}/5
					</span>
				</div>
				<p className="type-body text-text-default">
					{review.comment ?? 'Người đánh giá chưa để lại nhận xét chi tiết.'}
				</p>
				<div className="pt-2">
					<Button asChild variant="secondary">
						<Link to={APP_ROUTES.quizDetail(quizId)}>Quay về chi tiết bộ đề</Link>
					</Button>
				</div>
			</Card>
		</div>
	);
}
