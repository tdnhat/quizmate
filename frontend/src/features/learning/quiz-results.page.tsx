import * as React from 'react';
import { CheckCircle2, MessageSquareText, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { PageTopbar } from '@/layouts/app-shell';
import { ATTEMPT_SOURCE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { formatDuration, formatLocalDateTime, formatPercent } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { Alert, Button, Card, EmptyState, FilterChip, LoadError, ProgressRing, Skeleton, StatusBadge } from '@/shared/ui';
import { useResultDetailQuery } from './learning.api';

type ReviewFilter = 'all' | 'incorrect' | 'unanswered';

export default function QuizResultsPage() {
	const { quizId, resultId } = useParams();
	const [reviewFilter, setReviewFilter] = React.useState<ReviewFilter>('all');
	const { data: result, isLoading, isError } = useResultDetailQuery(resultId);

	if (isLoading) {
		return (
			<div className="space-y-4">
				<Skeleton className="h-44 w-full rounded-hero" />
				<Skeleton className="h-64 w-full rounded-container" />
			</div>
		);
	}

	if (isError || !result) {
		return <LoadError kind="not-found" title="Không tìm thấy kết quả làm bài" />;
	}

	const sourceLabel = getEnumLabel(ATTEMPT_SOURCE_LABELS, result.source, 'Tự luyện');
	const answersByQuestionId = new Map(result.resultAnswers.map((a) => [a.questionId, a]));
	const filteredQuestions = result.quiz.questions.filter((question) => {
		const ans = answersByQuestionId.get(question.id);
		if (reviewFilter === 'incorrect') return Boolean(ans) && ans?.isCorrect !== true;
		if (reviewFilter === 'unanswered') return !ans;
		return true;
	});

	return (
		<div className="space-y-6">
			<PageTopbar items={[{ label: 'Kỹ năng & Câu sai', to: APP_ROUTES.learning }, { label: 'Kết quả bài làm' }]} />
			<nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1.5 text-xs text-text-muted md:hidden">
				<Link to={APP_ROUTES.learning} className="hover:text-brand-strong transition-colors">
					Kỹ năng &amp; Câu sai
				</Link>
				<span aria-hidden="true">›</span>
				<span className="font-medium text-text-subtle">Kết quả bài làm</span>
			</nav>

			<Card variant="hero-tinted" className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
				<div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
					<ProgressRing
						size="lg"
						value={result.score}
						max={Math.max(1, result.maxScore)}
						tone={result.isPassed ? 'success' : 'danger'}
						centerValue={result.score}
						centerLabel={`/ ${result.maxScore} điểm`}
						ariaLabel={`Điểm số ${result.score} trên ${result.maxScore}`}
					/>
					<div className="min-w-0 space-y-2.5 text-center sm:text-left">
						<div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
							<StatusBadge
								label={`${result.isPassed ? 'Đạt' : 'Chưa đạt'} (${formatPercent(result.passRate * 100)})`}
								tone={result.isPassed ? 'success' : 'danger'}
							/>
							<StatusBadge label={sourceLabel} tone="info" />
						</div>
						<h1 className="type-h1 break-words text-text-default">{result.quiz.title}</h1>
						<div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 type-small type-numeric text-text-subtle sm:justify-start">
							<span className="inline-flex items-center gap-1.5">
								<span className="size-2.5 rounded-full bg-success-default" aria-hidden="true" />
								Đúng: {result.correctAnswersCount}
							</span>
							<span className="inline-flex items-center gap-1.5">
								<span className="size-2.5 rounded-full bg-danger-default" aria-hidden="true" />
								Sai: {result.incorrectAnswersCount}
							</span>
							<span className="inline-flex items-center gap-1.5">
								<span className="size-2.5 rounded-full bg-text-muted" aria-hidden="true" />
								Bỏ trống: {result.unansweredCount}
							</span>
							<span>Thời gian: {formatDuration(result.timeTaken)}</span>
						</div>
						<p className="type-caption font-normal text-text-muted">
							Hoàn thành lúc {formatLocalDateTime(result.attemptedAt)}
						</p>
					</div>
				</div>

				<div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:w-52 lg:flex-col">
					{result.assignmentId ? (
						<Button asChild variant="primary" size="lg" className="w-full">
							<Link to={APP_ROUTES.assignment(result.assignmentId)}>Về bài tập</Link>
						</Button>
					) : quizId && result.canRetake ? (
						<Button asChild variant="primary" size="lg" className="w-full">
							<Link to={APP_ROUTES.quizTake(quizId)}>
								<RotateCcw className="size-4" aria-hidden="true" />
								<span>Làm lại bộ đề</span>
							</Link>
						</Button>
					) : null}
					<Button asChild variant="secondary" size="md" className="w-full">
						<Link to={`${APP_ROUTES.aiTutor}?resultId=${result.id}`}>
							<Sparkles className="size-4 text-brand-strong" aria-hidden="true" />
							<span>Hỏi Gia sư AI</span>
						</Link>
					</Button>
				</div>
			</Card>

			{result.teacherFeedback && (
				<Alert tone="info" title="Nhận xét của giáo viên">
					<p className="flex items-start gap-2 text-text-default">
						<MessageSquareText className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-hidden="true" />
						<span>{result.teacherFeedback}</span>
					</p>
					{result.feedbackUpdatedAt && (
						<p className="mt-1 type-caption font-normal text-text-muted">
							Cập nhật lúc {formatLocalDateTime(result.feedbackUpdatedAt)}
						</p>
					)}
				</Alert>
			)}

			{!result.answersRevealed ? (
				<Alert tone="warning" title="Đáp án chưa được công bố">
					Điểm số đã được ghi nhận. Chi tiết đáp án sẽ hiển thị khi giáo viên hoặc hệ thống công bố.
				</Alert>
			) : (
				<section className="space-y-4">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<h2 className="type-h2 text-text-default">Xem lại từng câu hỏi</h2>
						<div className="flex flex-wrap items-center gap-2">
							<FilterChip selected={reviewFilter === 'all'} onClick={() => setReviewFilter('all')}>
								Tất cả ({result.quiz.questions.length})
							</FilterChip>
							<FilterChip selected={reviewFilter === 'incorrect'} onClick={() => setReviewFilter('incorrect')}>
								Chỉ câu sai ({result.incorrectAnswersCount})
							</FilterChip>
							<FilterChip selected={reviewFilter === 'unanswered'} onClick={() => setReviewFilter('unanswered')}>
								Bỏ trống ({result.unansweredCount})
							</FilterChip>
						</div>
					</div>
					<div className="space-y-3">
						{filteredQuestions.length === 0 ? (
							<EmptyState
								variant="no-results"
								title="Không có câu hỏi nào trong mục này"
								description="Thử chuyển bộ lọc để xem toàn bộ bài làm."
								action={
									<Button variant="secondary" onClick={() => setReviewFilter('all')}>
										Xem tất cả câu hỏi
									</Button>
								}
							/>
						) : (
							filteredQuestions.map((question) => {
							const originalIdx = result.quiz.questions.findIndex((q) => q.id === question.id);
							const ans = answersByQuestionId.get(question.id);
							const isCorrect = ans?.isCorrect === true;
							const isUnanswered = !ans;
							return (
								<Card
									key={question.id}
									className={cn(
										'space-y-3 p-5 sm:p-6',
										!isCorrect && !isUnanswered && 'border-danger-default/30',
									)}
								>
									<div className="flex flex-wrap items-center justify-between gap-2">
										<div className="flex flex-wrap items-center gap-2">
											<span className="type-numeric text-xs font-bold text-brand-strong">
												Câu {String(originalIdx + 1).padStart(2, '0')}
											</span>
											{isUnanswered ? (
												<StatusBadge label="Bỏ trống" tone="neutral" />
											) : isCorrect ? (
												<StatusBadge label="Đúng" tone="success" />
											) : (
												<StatusBadge label="Sai" tone="danger" />
											)}
											<span className="inline-flex items-center gap-1 type-numeric text-xs text-text-muted">
												{isCorrect ? (
													<CheckCircle2 className="size-3.5 text-success-default" aria-hidden="true" />
												) : (
													<XCircle className="size-3.5 text-danger-default" aria-hidden="true" />
												)}
												{ans?.earnedPoints ?? 0}/{question.points} điểm
											</span>
										</div>
										{!isCorrect && (
											<Link
												to={`${APP_ROUTES.aiTutor}?resultId=${result.id}`}
												className="inline-flex min-h-8 items-center gap-1.5 rounded-control bg-brand-subtle px-3 text-type-caption text-on-brand-subtle transition-colors hover:bg-brand-default hover:text-white"
											>
												<Sparkles className="size-3.5" aria-hidden="true" />
												Hỏi Gia sư AI câu này
											</Link>
										)}
									</div>
									<p className="type-h3 text-text-default">{question.text}</p>
									{question.explanation && (
										<p className="rounded-control border border-border-subtle bg-surface-subtle p-3.5 text-type-small text-text-subtle">
											<strong className="text-text-default">Giải thích:</strong> {question.explanation}
										</p>
									)}
								</Card>
							);
						})
						)}
					</div>
				</section>
			)}
		</div>
	);
}
