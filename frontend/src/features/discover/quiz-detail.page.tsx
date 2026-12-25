import { subjectCover } from './components/subject-cover';
import { quizAccessMessage } from '@/shared/quiz-access';
import * as React from 'react';
import { Bookmark, BookmarkCheck, Clock, Play, Radio, Star, Trophy } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { PageTopbar } from '@/layouts/app-shell';
import { useSession } from '@/shared/auth/use-session';
import {
	COGNITIVE_LEVEL_LABELS,
	QUESTION_TYPE_LABELS,
	getEnumLabel,
} from '@/shared/constants/enums';
import { formatDuration, formatLocalDateTime } from '@/shared/lib/format';
import { Tabs, TabList, TabPanel, Button, Card, EmptyState, LoadError, PageHeader, Skeleton } from '@/shared/ui';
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
		(activeTab === 'leaderboard' || activeRole === 'Student') && isAuthenticated,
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

	const questions = quiz.questions ?? [];
	const leaderboardItems = leaderboard?.items ?? [];
	const reviewItems = reviews?.items ?? [];
	const restriction = quizAccessMessage(quiz.accessBlock, questions.length);
	const canHost = isAuthenticated && (activeRole === 'Teacher' || activeRole === 'Admin');
	const isStudent = activeRole === 'Student';
	const typeCounts = Array.from(
		questions.reduce((acc, q) => {
			acc.set(q.questionType, (acc.get(q.questionType) ?? 0) + 1);
			return acc;
		}, new Map<string, number>()),
	);
	const difficultyLabel: Record<string, { text: string; className: string }> = {
		Beginner: { text: 'Cơ bản', className: 'bg-success-container text-on-success-container' },
		Intermediate: { text: 'Trung bình', className: 'bg-warning-container text-on-warning-container' },
		Advanced: { text: 'Nâng cao', className: 'bg-danger-container text-on-danger-container' },
	};
	const diff = difficultyLabel[quiz.difficulty] ?? difficultyLabel.Beginner;
	const actionButtons = (
		<>
			{!restriction && (
				<Button asChild variant="primary" size="lg">
					<Link to={APP_ROUTES.quizTake(quiz.id)}>
						<Play className="size-4" aria-hidden="true" />
						<span>Bắt đầu tự luyện</span>
					</Link>
				</Button>
			)}
			{isAuthenticated && (
				<Button
					variant="secondary"
					size="lg"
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
				<Button asChild variant="secondary" size="lg">
					<Link to={APP_ROUTES.quizHost(quiz.id)}>
						<Radio className="size-4" aria-hidden="true" />
						<span>Mở phòng Live</span>
					</Link>
				</Button>
			)}
		</>
	);

	return (
		<Tabs<DetailTab> value={activeTab} onValueChange={setActiveTab} className="space-y-6">
			{isStudent && (
				<PageTopbar items={[{ label: 'Tất cả bộ đề', to: APP_ROUTES.quizzesAll }, { label: quiz.title }]} />
			)}
			<div className={isStudent ? 'grid items-start gap-6 lg:grid-cols-12' : 'space-y-5'}>
				<div className={isStudent ? 'min-w-0 space-y-5 lg:col-span-8' : 'min-w-0 space-y-5'}>
					{isStudent ? (
						<>
							<nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1.5 text-xs text-text-muted md:hidden">
								<Link to={APP_ROUTES.quizzesAll} className="hover:text-brand-strong transition-colors">
									Tất cả bộ đề
								</Link>
								<span aria-hidden="true">›</span>
								<span className="truncate font-medium text-text-subtle">{quiz.title}</span>
							</nav>
							<Card variant="hero" padding="none" className="overflow-hidden shadow-hero">
								<div className="relative h-52 overflow-hidden bg-brand-subtle sm:h-56">
									<img
										className="size-full object-cover"
										alt=""
										src={quiz.thumbnail || subjectCover(quiz.subjectName)}
									/>
									<div className="absolute inset-0 bg-gradient-to-t from-on-brand-subtle/85 via-on-brand-subtle/25 to-transparent" />
									<div className="absolute left-5 top-4 flex flex-wrap gap-2 text-[11px] font-semibold">
										{quiz.subjectName && (
											<span className="rounded-full bg-surface-default/95 px-3 py-1 text-brand-strong">
												{quiz.subjectName}
											</span>
										)}
										<span className={`rounded-full px-3 py-1 ${diff.className}`}>{diff.text}</span>
										{reviewSummary && reviewSummary.totalReviews > 0 && (
											<span className="inline-flex items-center gap-1 rounded-full bg-surface-default/95 px-3 py-1 text-text-default">
												{reviewSummary.averageRating.toFixed(1)}
												<Star className="size-3 fill-warning-default text-warning-default" aria-hidden="true" />
												({reviewSummary.totalReviews})
											</span>
										)}
									</div>
									<div className="absolute inset-x-5 bottom-4 text-white">
										<h1 className="type-h1 break-words">{quiz.title}</h1>
									</div>
								</div>
								<div className="space-y-5 p-6">
									{quiz.description && (
										<p className="text-type-body text-text-subtle">{quiz.description}</p>
									)}
									<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
										<div className="rounded-control bg-surface-subtle p-3.5">
											<p className="type-h3 type-numeric text-text-default">{quiz.questionCount} câu</p>
											<p className="type-caption font-normal text-text-muted">Số câu hỏi</p>
										</div>
										<div className="rounded-control bg-surface-subtle p-3.5">
											<p className="inline-flex items-center gap-1 type-h3 type-numeric text-text-default">
												<Clock className="size-4 text-brand-strong" aria-hidden="true" />
												{quiz.timeMinutes ? `${quiz.timeMinutes} phút` : 'Tự do'}
											</p>
											<p className="type-caption font-normal text-text-muted">Thời lượng</p>
										</div>
										<div className="rounded-control bg-surface-subtle p-3.5">
											<p className="type-h3 type-numeric text-text-default">{quiz.passingScore}%</p>
											<p className="type-caption font-normal text-text-muted">Điểm đạt</p>
										</div>
										<div className="rounded-control bg-surface-subtle p-3.5">
											<p className="inline-flex items-center gap-1 type-h3 type-numeric text-warning-default">
												<Star className="size-4 fill-warning-default" aria-hidden="true" />
												{reviewSummary && reviewSummary.totalReviews > 0
													? reviewSummary.averageRating.toFixed(1)
													: '—'}
											</p>
											<p className="type-caption font-normal text-text-muted">Đánh giá</p>
										</div>
									</div>
									{!restriction && typeCounts.length > 0 && (
										<div className="space-y-2 border-t border-border-subtle pt-4">
											<p className="type-caption uppercase tracking-wide text-text-subtle">
												Phân bổ dạng câu hỏi
											</p>
											<div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
												{typeCounts.map(([type, count], idx) => (
													<span
														key={type}
														className={
															idx === 0
																? 'rounded-full bg-brand-subtle px-2.5 py-1 text-on-brand-subtle'
																: 'rounded-full bg-surface-subtle px-2.5 py-1 text-text-subtle'
														}
													>
														{getEnumLabel(QUESTION_TYPE_LABELS, type)} ({count})
													</span>
												))}
											</div>
										</div>
									)}
									<div className="flex flex-wrap gap-3 pt-1">{actionButtons}</div>
								</div>
							</Card>
						</>
					) : (
						<>
							<PageHeader
								title={quiz.title}
								description={quiz.description ?? undefined}
								breadcrumbs={[
									{ label: 'Bộ đề', to: APP_ROUTES.quizzesAll },
									{ label: quiz.title },
								]}
								actions={actionButtons}
							/>
							<Card className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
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
						</>
					)}

					<div className="border-b border-border-subtle">
						<TabList
							label="Chi tiết bộ đề"
							items={[
								{ id: 'preview', label: restriction ? 'Xem trước' : `Xem trước (${questions.length})` },
								{ id: 'leaderboard', label: 'Bảng xếp hạng' },
								{ id: 'reviews', label: `Đánh giá (${reviewSummary?.totalReviews ?? 0})` },
							]}
						/>
					</div>

					<TabPanel value="preview">
						<div className="space-y-3">
							{restriction && <p role="status" className="text-sm text-text-subtle">{restriction}</p>}
							{!restriction && questions.slice(0, 10).map((question, idx) => (
								<Card key={question.id} className="space-y-2 p-4">
									<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
										<span className="type-numeric font-semibold text-brand-strong">
											Câu {idx + 1}
										</span>
										<div className="flex flex-wrap items-center gap-2">
											<span>{getEnumLabel(QUESTION_TYPE_LABELS, question.questionType)}</span>
											<span aria-hidden="true">·</span>
											<span>{getEnumLabel(COGNITIVE_LEVEL_LABELS, question.cognitiveLevel)}</span>
										</div>
									</div>
									<p className="text-sm font-medium text-text-default">{question.text}</p>
								</Card>
							))}
						</div>
					</TabPanel>

					<TabPanel value="leaderboard">
						{!isAuthenticated ? (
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
							<Skeleton className="h-48 w-full rounded-container" />
						) : leaderboardItems.length > 0 ? (
							<Card padding="none" className="divide-y divide-border-subtle overflow-hidden">
								{leaderboardItems.map((entry) => (
									<div key={entry.userId} className="flex items-center justify-between gap-3 px-4 py-3">
										<div className="flex min-w-0 items-center gap-3">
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
						)}
					</TabPanel>

					<TabPanel value="reviews">
						{reviewsLoading ? (
							<Skeleton className="h-40 w-full rounded-container" />
						) : reviewItems.length > 0 ? (
							<div className="space-y-3">
								{reviewItems.map((review) => (
									<Link key={review.id} to={APP_ROUTES.quizReview(quiz.id, review.id)} className="block rounded-container">
										<Card variant="interactive" className="space-y-2 p-4">
											<div className="flex items-center justify-between gap-2">
												<span className="text-sm font-semibold text-text-default">
													{review.displayName ?? review.userName ?? 'Học viên QuizMate'}
												</span>
												<span className="inline-flex items-center gap-1 type-numeric text-xs font-bold text-warning-default">
													<Star className="size-3.5 fill-warning-default" aria-hidden="true" />
													{review.rating}/5
												</span>
											</div>
											{review.comment && <p className="text-sm text-text-subtle">{review.comment}</p>}
											<p className="type-caption font-normal text-text-muted">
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
						)}
					</TabPanel>
				</div>

				{isStudent && activeTab !== 'leaderboard' && (
					<Card className="space-y-4 p-5 lg:sticky lg:top-24 lg:col-span-4">
						<div className="flex items-center justify-between gap-2">
							<h2 className="type-h3 flex items-center gap-2 text-text-default">
								<Trophy className="size-5 text-warning-default" aria-hidden="true" />
								Bảng xếp hạng
							</h2>
							{leaderboardItems.length > 0 && (
								<button
									type="button"
									onClick={() => setActiveTab('leaderboard')}
									className="text-xs font-semibold text-brand-strong hover:underline cursor-pointer"
								>
									Xem tất cả
								</button>
							)}
						</div>
						{leaderboardLoading ? (
							<Skeleton className="h-32 w-full rounded-control" />
						) : leaderboardItems.length >= 3 ? (
							<div className="grid grid-cols-3 items-end gap-2 pt-2">
								{[leaderboardItems[1]!, leaderboardItems[0]!, leaderboardItems[2]!].map((entry) => {
									const isFirst = entry.rank === 1;
									const initials = entry.displayName
										.split(' ')
										.filter(Boolean)
										.slice(-2)
										.map((part) => part[0]?.toUpperCase() ?? '')
										.join('') || 'QM';
									return (
										<div
											key={entry.userId}
											className={
												isFirst
													? 'flex flex-col items-center gap-1 rounded-control border-2 border-brand-default bg-brand-subtle p-3 text-center shadow-card'
													: 'flex flex-col items-center gap-1 rounded-control border border-border-subtle bg-surface-subtle p-2.5 text-center'
											}
										>
											<span
												className={
													isFirst
														? 'flex size-9 items-center justify-center rounded-full bg-brand-default type-caption type-numeric text-white'
														: 'flex size-8 items-center justify-center rounded-full border border-border-control bg-surface-default type-caption type-numeric text-text-default'
												}
											>
												{initials}
											</span>
											<p className={isFirst ? 'w-full truncate type-caption text-on-brand-subtle' : 'w-full truncate text-[11px] font-semibold text-text-default'}>
												{entry.displayName}
											</p>
											<span className={isFirst ? 'type-numeric text-[11px] font-semibold text-brand-strong' : 'type-numeric text-[11px] text-text-subtle'}>
												{entry.bestScore}/{entry.maxScore}
											</span>
											<span
												className={
													isFirst
														? 'w-full rounded bg-brand-default py-0.5 type-numeric text-[10px] font-semibold text-white'
														: 'w-full rounded bg-surface-muted py-0.5 type-numeric text-[10px] font-semibold text-text-default'
												}
											>
												#{entry.rank}
											</span>
										</div>
									);
								})}
							</div>
						) : leaderboardItems.length > 0 ? (
							<ol className="space-y-2">
								{leaderboardItems.map((entry) => (
									<li key={entry.userId} className="flex items-center gap-2 rounded-control bg-surface-subtle p-3 text-sm">
										<strong className="type-numeric text-brand-strong">#{entry.rank}</strong>
										<span className="min-w-0 flex-1 truncate">{entry.displayName}</span>
										<strong className="type-numeric">{entry.bestScore}/{entry.maxScore}</strong>
									</li>
								))}
							</ol>
						) : (
							<p className="text-sm text-text-subtle">Chưa có dữ liệu bảng xếp hạng</p>
						)}
					</Card>
				)}
			</div>
		</Tabs>
	);
}
