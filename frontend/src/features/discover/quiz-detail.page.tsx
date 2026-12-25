import { quizAccessMessage } from '@/shared/quiz-access';
import * as React from 'react';
import { Bookmark, BookmarkCheck, Clock, Play, Radio, Star, Trophy } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { useSession } from '@/shared/auth/use-session';
import {
	COGNITIVE_LEVEL_LABELS,
	QUESTION_TYPE_LABELS,
	getEnumLabel,
} from '@/shared/constants/enums';
import { formatDuration, formatLocalDateTime } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { Button, Card, EmptyState, LoadError, PageHeader, Skeleton } from '@/shared/ui';
import {
	useQuizDetailQuery,
	useQuizLeaderboardQuery,
	useQuizReviewSummaryQuery,
	useQuizReviewsQuery,
	useSavedQuizStatusQuery,
	useToggleSavedQuizMutation,
} from './discover.api';

type DetailTab = 'preview' | 'leaderboard' | 'reviews';

export default function QuizDetailPage() {
	const { quizId } = useParams();
	const [activeTab, setActiveTab] = React.useState<DetailTab>('preview');
	const { isAuthenticated, activeRole } = useSession();

	const { data: quiz, isLoading, isError } = useQuizDetailQuery(quizId);
	const { data: reviewSummary } = useQuizReviewSummaryQuery(quizId);
	const { data: savedStatus } = useSavedQuizStatusQuery(quizId, isAuthenticated);
	const toggleSave = useToggleSavedQuizMutation(quizId);
	const { data: leaderboard, isLoading: leaderboardLoading } = useQuizLeaderboardQuery(
		quizId,
		activeTab === 'leaderboard' && isAuthenticated,
	);
	const { data: reviews, isLoading: reviewsLoading } = useQuizReviewsQuery(
		quizId,
		activeTab === 'reviews',
	);

	if (isLoading) {
		return (
			<div className="space-y-4">
				<Skeleton className="h-10 w-80" />
				<Skeleton className="h-32 w-full" />
				<Skeleton className="h-64 w-full" />
			</div>
		);
	}

	if (isError || !quiz) {
		return (
			<LoadError
				kind="not-found"
				title="Không tìm thấy bộ đề"
				description="Bộ đề có thể chưa được xuất bản hoặc bạn chưa có quyền truy cập."
				action={
					<Button asChild variant="secondary">
						<Link to={APP_ROUTES.quizzesAll}>Quay về tất cả bộ đề</Link>
					</Button>
				}
			/>
		);
	}

	const restriction = quizAccessMessage(quiz.accessBlock, quiz.questions.length);
	const canHost = isAuthenticated && (activeRole === 'Teacher' || activeRole === 'Admin');

	return (
		<div className="space-y-6">
			<PageHeader
				title={quiz.title}
				description={quiz.description ?? undefined}
				breadcrumbs={[
					{ label: 'Bộ đề', to: APP_ROUTES.quizzesAll },
					{ label: quiz.title },
				]}
				actions={
					<>
						{isAuthenticated && (
							<Button
								variant="secondary"
								onClick={() => toggleSave.mutate()}
								disabled={toggleSave.isPending}
							>
								{savedStatus?.isSaved ? (
									<>
										<BookmarkCheck className="size-4 text-brand-strong" aria-hidden="true" />
										<span>Đã lưu</span>
									</>
								) : (
									<>
										<Bookmark className="size-4" aria-hidden="true" />
										<span>Lưu bộ đề</span>
									</>
								)}
							</Button>
						)}
						{canHost && (
							<Button asChild variant="secondary">
								<Link to={APP_ROUTES.quizHost(quiz.id)}>
									<Radio className="size-4" aria-hidden="true" />
									<span>Mở phòng Live</span>
								</Link>
							</Button>
						)}
						{!restriction && <Button asChild variant="primary">
							<Link to={APP_ROUTES.quizTake(quiz.id)}>
								<Play className="size-4" aria-hidden="true" />
								<span>Bắt đầu tự luyện</span>
							</Link>
						</Button>}
					</>
				}
				tabs={
					<div className="flex gap-1 overflow-x-auto" role="tablist" aria-label="Chi tiết bộ đề">
						{(
							[
								{ id: 'preview', label: restriction ? 'Xem trước' : `Xem trước (${quiz.questions.length})` },
								{ id: 'leaderboard', label: 'Bảng xếp hạng' },
								{ id: 'reviews', label: `Đánh giá (${reviewSummary?.totalReviews ?? 0})` },
							] as Array<{ id: DetailTab; label: string }>
						).map((tab) => (
							<button
								key={tab.id}
								type="button"
								role="tab"
								aria-selected={activeTab === tab.id}
								onClick={() => setActiveTab(tab.id)}
								className={cn(
									'min-h-[44px] shrink-0 border-b-2 px-4 text-sm font-medium transition-colors cursor-pointer',
									activeTab === tab.id
										? 'border-brand-default text-brand-strong font-semibold'
										: 'border-transparent text-text-subtle hover:text-text-default',
								)}
							>
								{tab.label}
							</button>
						))}
					</div>
				}
			/>

			{/* Metadata strip */}
			<Card className="flex flex-wrap items-center gap-6 p-4">
				<div>
					<p className="type-caption text-text-muted">Số câu hỏi</p>
					<p className="type-numeric text-base font-bold text-text-default">{quiz.questionCount}</p>
				</div>
				<div>
					<p className="type-caption text-text-muted">Thời lượng</p>
					<p className="inline-flex items-center gap-1 type-numeric text-base font-bold text-text-default">
						<Clock className="size-4 text-brand-strong" aria-hidden="true" />
						{quiz.timeMinutes ? `${quiz.timeMinutes} phút` : 'Không giới hạn'}
					</p>
				</div>
				<div>
					<p className="type-caption text-text-muted">Điểm đạt</p>
					<p className="type-numeric text-base font-bold text-text-default">{quiz.passingScore}%</p>
				</div>
				<div>
					<p className="type-caption text-text-muted">Đánh giá</p>
					<p className="inline-flex items-center gap-1 type-numeric text-base font-bold text-warning-default">
						<Star className="size-4 fill-warning-default" aria-hidden="true" />
						{reviewSummary && reviewSummary.totalReviews > 0
							? reviewSummary.averageRating.toFixed(1)
							: '—'}
					</p>
				</div>
			</Card>

			{activeTab === 'preview' && (
				<div className="space-y-3">
					{restriction && <p role="status">{restriction}</p>}
					{!restriction && quiz.questions.slice(0, 10).map((question, idx) => (
						<Card key={question.id} className="space-y-2 p-4">
							<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
								<span className="type-numeric font-semibold text-brand-strong">
									Câu {idx + 1}
								</span>
								<div className="flex flex-wrap items-center gap-2">
									<span>{getEnumLabel(QUESTION_TYPE_LABELS, question.questionType)}</span>
									<span>·</span>
									<span>{getEnumLabel(COGNITIVE_LEVEL_LABELS, question.cognitiveLevel)}</span>
								</div>
							</div>
							<p className="text-sm font-medium text-text-default">{question.text}</p>
						</Card>
					))}
				</div>
			)}

			{activeTab === 'leaderboard' && (
				!isAuthenticated ? (
					<EmptyState
						variant="no-data"
						title="Đăng nhập để xem bảng xếp hạng"
						description="Theo dõi thứ hạng của bạn so với các học sinh khác."
						action={
							<Button asChild variant="primary">
								<Link to={APP_ROUTES.login}>Đăng nhập</Link>
							</Button>
						}
					/>
				) : leaderboardLoading ? (
					<Skeleton className="h-48 w-full" />
				) : leaderboard && leaderboard.items.length > 0 ? (
					<Card className="divide-y divide-border-subtle p-0 overflow-hidden">
						{leaderboard.items.map((entry) => (
							<div key={entry.userId} className="flex items-center justify-between gap-3 px-4 py-3">
								<div className="flex items-center gap-3 min-w-0">
									<span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-subtle type-numeric text-xs font-bold text-on-brand-subtle">
										{entry.rank <= 3 ? <Trophy className="size-4 text-warning-default" aria-hidden="true" /> : entry.rank}
									</span>
									<span className="truncate text-sm font-medium text-text-default">
										{entry.displayName}
									</span>
								</div>
								<div className="flex items-center gap-4 type-numeric text-sm">
									<span className="font-bold text-brand-strong">
										{entry.bestScore}/{entry.maxScore}
									</span>
									<span className="text-xs text-text-muted">
										{formatDuration(entry.timeTaken)}
									</span>
								</div>
							</div>
						))}
					</Card>
				) : (
					<EmptyState
						variant="no-data"
						title="Chưa có dữ liệu bảng xếp hạng"
						description="Hãy là người đầu tiên hoàn thành bộ đề này."
					/>
				)
			)}

			{activeTab === 'reviews' && (
				reviewsLoading ? (
					<Skeleton className="h-40 w-full" />
				) : reviews && reviews.items.length > 0 ? (
					<div className="space-y-3">
						{reviews.items.map((review) => (
							<Link key={review.id} to={APP_ROUTES.quizReview(quiz.id, review.id)} className="block">
								<Card variant="interactive" className="space-y-2 p-4">
									<div className="flex items-center justify-between gap-2">
										<span className="font-semibold text-sm text-text-default">
											{review.displayName ?? review.userName ?? 'Học viên QuizMate'}
										</span>
										<span className="inline-flex items-center gap-1 type-numeric text-xs font-bold text-warning-default">
											<Star className="size-3.5 fill-warning-default" aria-hidden="true" />
											{review.rating}/5
										</span>
									</div>
									{review.comment && <p className="text-sm text-text-subtle">{review.comment}</p>}
									<p className="type-caption text-text-muted">
										{formatLocalDateTime(review.createdAt)}
									</p>
								</Card>
							</Link>
						))}
					</div>
				) : (
					<EmptyState
						variant="no-data"
						title="Chưa có đánh giá nào"
						description="Hoàn thành bộ đề để chia sẻ cảm nhận của bạn."
					/>
				)
			)}
		</div>
	);
}
