import { CheckCircle2, MessageSquareText, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { ATTEMPT_SOURCE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { formatDuration, formatLocalDateTime, formatPercent } from '@/shared/lib/format';
import { Alert, Button, Card, LoadError, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { useResultDetailQuery } from './learning.api';

export default function QuizResultsPage() {
	const { quizId, resultId } = useParams();
	const { data: result, isLoading, isError } = useResultDetailQuery(resultId);

	if (isLoading) {
		return (
			<div className="space-y-4">
				<Skeleton className="h-10 w-72" />
				<Skeleton className="h-36 w-full" />
				<Skeleton className="h-64 w-full" />
			</div>
		);
	}

	if (isError || !result) {
		return <LoadError kind="not-found" title="Không tìm thấy kết quả làm bài" />;
	}

	const sourceLabel = getEnumLabel(ATTEMPT_SOURCE_LABELS, result.source, 'Tự luyện');
	const answersByQuestionId = new Map(result.resultAnswers.map((a) => [a.questionId, a]));

	return (
		<div className="space-y-6">
			<Card className="flex flex-col items-center gap-5 p-5 sm:flex-row sm:p-7">
				<div
					className="grid size-24 shrink-0 place-items-center rounded-full p-2"
					style={{ background: 'conic-gradient(var(--' + (result.isPassed ? 'success-default' : 'danger-default') + ') ' + Math.min(100, Math.max(0, result.score / Math.max(result.maxScore, 1) * 100)) + '%, var(--surface-muted) 0)' }}
				>
					<span className="type-numeric grid size-full place-items-center rounded-full bg-surface-default text-xl font-bold">{result.score}</span>
				</div>
				<div className="min-w-0 flex-1">
			<PageHeader
				title={`Kết quả: ${result.quiz.title}`}
				description={`${sourceLabel} · ${formatLocalDateTime(result.attemptedAt)}`}
				breadcrumbs={[
					{ label: 'Kỹ năng & Câu sai', to: APP_ROUTES.learning },
					{ label: 'Kết quả' },
				]}
				actions={
					<>
						<Button asChild variant="secondary">
							<Link to={`${APP_ROUTES.aiTutor}?resultId=${result.id}`}>
								<Sparkles className="size-4" aria-hidden="true" />
								<span>Hỏi Gia sư AI</span>
							</Link>
						</Button>
						{result.assignmentId ? (
							<Button asChild variant="primary">
								<Link to={APP_ROUTES.assignment(result.assignmentId)}>Về bài tập</Link>
							</Button>
						) : quizId && result.canRetake && (
							<Button asChild variant="primary">
								<Link to={APP_ROUTES.quizTake(quizId)}>
									<RotateCcw className="size-4" aria-hidden="true" />
									<span>Làm lại</span>
								</Link>
							</Button>
						)}
					</>
				}
			/>

				</div>
			</Card>
			<Card className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
				<div>
					<p className="type-caption text-text-muted">Điểm số</p>
					<p className="type-numeric text-2xl font-bold text-brand-strong">
						{result.score}/{result.maxScore}
					</p>
				</div>
				<div>
					<p className="type-caption text-text-muted">Tỉ lệ đúng</p>
					<p className="type-numeric text-2xl font-bold text-text-default">
						{formatPercent(result.passRate * 100)}
					</p>
				</div>
				<div>
					<p className="type-caption text-text-muted">Thời gian</p>
					<p className="type-numeric text-2xl font-bold text-text-default">
						{formatDuration(result.timeTaken)}
					</p>
				</div>
				<div className="flex flex-col items-start justify-center gap-1.5">
					<p className="type-caption text-text-muted">Trạng thái</p>
					<StatusBadge
						label={result.isPassed ? 'Đạt' : 'Chưa đạt'}
						tone={result.isPassed ? 'success' : 'danger'}
					/>
				</div>
			</Card>

			{result.teacherFeedback && (
				<Alert tone="info" title="Nhận xét của giáo viên">
					<p className="flex items-start gap-2 text-text-default">
						<MessageSquareText className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-hidden="true" />
						<span>{result.teacherFeedback}</span>
					</p>
					{result.feedbackUpdatedAt && (
						<p className="mt-1 type-caption text-text-muted">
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
				<div className="space-y-3">
					<h2 className="type-h2 text-text-default">Chi tiết từng câu</h2>
					{result.quiz.questions.map((question, idx) => {
						const ans = answersByQuestionId.get(question.id);
						const isCorrect = ans?.isCorrect === true;
						const isUnanswered = !ans;
						return (
							<Card key={question.id} className="space-y-2.5 p-4">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<span className="type-numeric text-xs font-bold text-brand-strong">
										Câu {idx + 1}
									</span>
									{isUnanswered ? (
										<StatusBadge label="Bỏ trống" tone="neutral" />
									) : isCorrect ? (
										<StatusBadge label="Đúng" tone="success" />
									) : (
										<StatusBadge label="Sai" tone="danger" />
									)}
								</div>
								<p className="text-sm font-medium text-text-default">{question.text}</p>
								<div className="flex items-center gap-2 text-xs text-text-subtle">
									{isCorrect ? (
										<CheckCircle2 className="size-4 text-success-default" aria-hidden="true" />
									) : (
										<XCircle className="size-4 text-danger-default" aria-hidden="true" />
									)}
									<span className="type-numeric">
										Điểm đạt: {ans?.earnedPoints ?? 0}/{question.points}
									</span>
								</div>
								{question.explanation && (
									<p className="rounded-control bg-surface-subtle px-3 py-2 text-xs text-text-subtle">
										<strong>Giải thích:</strong> {question.explanation}
									</p>
								)}
							</Card>
						);
					})}
				</div>
			)}
		</div>
	);
}
