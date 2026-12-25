import * as React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { useResultDetailQuery } from '@/features/learning/learning.api';
import { isApiError } from '@/shared/api/api-error';
import { formatLocalDateTime, formatPercent } from '@/shared/lib/format';
import {
	Alert,
	Button,
	Card,
	FieldWrapper,
	LoadError,
	PageHeader,
	Skeleton,
	StatusBadge,
	Textarea,
} from '@/shared/ui';
import { useAssignmentSubmissionsQuery, useSaveTeacherFeedbackMutation } from './assignments.api';

/**
 * 06.28–06.30: Submission Detail & Teacher Feedback wired to BE P0-1 (`GET /api/results/:id` & `PUT /api/results/:id/feedback`).
 * Never renders "read-only" banners or internal endpoint names.
 */
export default function SubmissionDetailPage() {
	const { assignmentId, studentId } = useParams();
	const submissions = useAssignmentSubmissionsQuery(assignmentId, true);
	const resultId = submissions.data?.find((row) => row.studentId === Number(studentId))?.bestResultId?.toString();

	const { data: result, isLoading, isError } = useResultDetailQuery(resultId);
	const saveFeedback = useSaveTeacherFeedbackMutation(resultId);
	const [feedback, setFeedback] = React.useState('');
	const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

	React.useEffect(() => {
		if (result?.teacherFeedback !== undefined && result?.teacherFeedback !== null) {
			setFeedback(result.teacherFeedback);
		}
	}, [result?.teacherFeedback]);

	if (submissions.isLoading || isLoading) return <Skeleton className="h-64 w-full" />;
	if (isError || !result) {
		return <LoadError kind="not-found" title="Không tìm thấy chi tiết bài nộp" />;
	}

	const studentName = result.studentDisplayName ?? 'học sinh';
	const answersByQuestionId = new Map(result.resultAnswers.map((a) => [a.questionId, a]));

	const handleSaveFeedback = (event: React.FormEvent) => {
		event.preventDefault();
		setErrorMsg(null);
		if (feedback.length > 2000) {
			setErrorMsg('Nhận xét tối đa 2000 ký tự.');
			return;
		}
		saveFeedback.mutate(feedback, {
			onSuccess: () => toast.success('Đã lưu nhận xét'),
			onError: (err) => setErrorMsg(isApiError(err) ? err.message : 'Không thể lưu nhận xét.'),
		});
	};

	return (
		<div className="space-y-6">
			<PageHeader
				title={`Câu trả lời của ${studentName}`}
				description={`${result.quiz.title} · Nộp lúc ${formatLocalDateTime(result.attemptedAt)}`}
				breadcrumbs={[
					{ label: 'Bài nộp', to: APP_ROUTES.submissions },
					...(assignmentId ? [{ label: 'Chi tiết bài tập', to: APP_ROUTES.assignment(assignmentId) }] : []),
					{ label: studentName },
				]}
			/>

			<Card className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3">
				<div>
					<p className="type-caption text-text-muted">Điểm số</p>
					<p className="type-numeric text-2xl font-bold text-brand-strong">
						{result.score}/{result.maxScore}
					</p>
				</div>
				<div>
					<p className="type-caption text-text-muted">Tỉ lệ đạt</p>
					<p className="type-numeric text-2xl font-bold text-text-default">
						{formatPercent(result.passRate * 100)}
					</p>
				</div>
				<div className="flex flex-col items-start justify-center gap-1">
					<p className="type-caption text-text-muted">Kết quả</p>
					<StatusBadge label={result.isPassed ? 'Đạt' : 'Chưa đạt'} tone={result.isPassed ? 'success' : 'danger'} />
				</div>
			</Card>

			{/* Teacher Feedback Editor */}
			<Card className="space-y-4 p-5">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2 className="type-h3 text-text-default">Nhận xét của giáo viên</h2>
					{result.feedbackUpdatedAt && (
						<span className="type-caption text-text-muted">
							Cập nhật lúc {formatLocalDateTime(result.feedbackUpdatedAt)}
						</span>
					)}
				</div>
				{errorMsg && <Alert tone="danger">{errorMsg}</Alert>}
				<form onSubmit={handleSaveFeedback} className="space-y-3">
					<FieldWrapper
						id="teacher-feedback-input"
						label="Nội dung nhận xét"
						hint={`${feedback.length} / 2000 ký tự · Học sinh và phụ huynh liên kết cùng xem được`}
					>
						<Textarea
							id="teacher-feedback-input"
							value={feedback}
							onChange={(e) => setFeedback(e.target.value)}
							placeholder="Ghi lời khen hoặc gợi ý ôn tập cho học sinh..."
						/>
					</FieldWrapper>
					<div className="flex justify-end">
						<Button type="submit" variant="primary" isLoading={saveFeedback.isPending}>
							Lưu nhận xét
						</Button>
					</div>
				</form>
			</Card>

			{/* Per-question Breakdown */}
			<div className="space-y-3">
				<h2 className="type-h2 text-text-default">Chi tiết từng câu</h2>
				{result.quiz.questions.map((question, idx) => {
					const ans = answersByQuestionId.get(question.id);
					const isCorrect = ans?.isCorrect === true;
					return (
						<Card key={question.id} className="space-y-2 p-4">
							<div className="flex flex-wrap items-center justify-between gap-2">
								<span className="type-numeric text-xs font-bold text-brand-strong">Câu {idx + 1}</span>
								<StatusBadge
									label={!ans ? 'Bỏ trống' : isCorrect ? 'Đúng' : 'Sai'}
									tone={!ans ? 'neutral' : isCorrect ? 'success' : 'danger'}
								/>
							</div>
							<p className="text-sm font-medium text-text-default">{question.text}</p>
							<div className="flex items-center gap-2 text-xs text-text-subtle">
								{isCorrect ? (
									<CheckCircle2 className="size-4 text-success-default" aria-hidden="true" />
								) : (
									<XCircle className="size-4 text-danger-default" aria-hidden="true" />
								)}
								<span className="type-numeric">
									Điểm câu này: {ans?.earnedPoints ?? 0}/{question.points}
								</span>
							</div>
						</Card>
					);
				})}
			</div>
		</div>
	);
}
