import { Star } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { formatLocalDateTime } from '@/shared/lib/format';
import { Button, Card, LoadError, PageHeader, Skeleton } from '@/shared/ui';
import { useQuizReviewDetailQuery } from './discover.api';

export default function ReviewDetailPage() {
	const { quizId, reviewId } = useParams();
	const { data: review, isLoading, isError } = useQuizReviewDetailQuery(quizId, reviewId);

	if (isLoading) {
		return <Skeleton className="h-48 w-full" />;
	}

	if (isError || !review || !quizId) {
		return <LoadError kind="not-found" title="Không tìm thấy đánh giá" />;
	}

	return (
		<div className="space-y-5">
			<PageHeader
				title="Chi tiết đánh giá"
				breadcrumbs={[
					{ label: 'Bộ đề', to: APP_ROUTES.quizzesAll },
					{ label: 'Chi tiết bộ đề', to: APP_ROUTES.quizDetail(quizId) },
					{ label: 'Đánh giá' },
				]}
			/>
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
