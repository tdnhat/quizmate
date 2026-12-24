import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { parseEntityId } from '@/lib/entity-id';
import { hasRole } from '@/shared/auth/permissions';
import { APP_ROUTES } from '@/config/app-routes';
import { localize } from '@/lib/language';
import { Button } from '@/shared/ui/button';
import { buildSubmissionScopeKey, loadPendingSubmission } from '../utils/pending-submission.utility';
import { canResume, restorePractice } from '../utils/practice-draft.utility';
import { useSession } from '@/shared/auth/use-session';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { TAKE_QUIZ_MESSAGES as M } from '../configurations/messages.const';
import { useQuizById, useResultById } from '../hooks/quizzes.queries';
import { retryQuiz } from '../utils/retry.utility';
import { PendingSubmissionRecoveryContainer } from './pending-submission-recovery.container';
import { ExamFocus } from '../views/exam-focus.view';
import { QuizAttempt } from './quiz-attempt.container';

export function TakeQuizContainer() {
	const { quizId: rawQuizId } = useParams<{ quizId: string }>();
	const quizId = parseEntityId(rawQuizId);
	const [params] = useSearchParams();
	const pinned = params.get('publishedId');
	const retry = params.get('retryOfResultId');
	if (retry !== null)
		return (
			<RetryContainer
				quizId={quizId}
				originalId={pinned === null ? parseEntityId(retry) : undefined}
			/>
		);
	return <SoloContainer quizId={quizId} pinned={pinned} />;
}
function RetryContainer({ quizId, originalId }: { quizId?: number; originalId?: number }) {
	const { user, isLoading } = useSession();
	const [clearedPending, setClearedPending] = useState(false);
	const scopeKey = useMemo(
		() => buildSubmissionScopeKey({ quizId: quizId ?? 0, retryOfResultId: originalId }),
		[quizId, originalId],
	);
	const pending = useMemo(
		() => (user?.id && originalId && !clearedPending ? loadPendingSubmission(user.id, scopeKey) : null),
		[user?.id, originalId, clearedPending, scopeKey],
	);
	const original = useResultById(pending || isLoading ? undefined : originalId);
	const quiz = useMemo(
		() =>
			original.data && original.data.id === originalId && original.data.quiz.id === quizId
				? retryQuiz(original.data, user?.id)
				: undefined,
		[original.data, originalId, quizId, user?.id],
	);
	if (pending) {
		return (
			<PendingSubmissionRecoveryContainer
				entry={pending}
				onCleared={() => setClearedPending(true)}
				backLink={
					quizId && originalId ? (
						<Link to={APP_ROUTES.quizResults(quizId, originalId)}>
							{localize('Back to result', 'Về kết quả')}
						</Link>
					) : undefined
				}
			/>
		);
	}
	if (isLoading || original.isLoading) return <PageLoader />;
	if (!quiz || !originalId)
		return (
			<LoadError
				mode="page"
				title={M.loadErrorTitle}
				message={M.loadErrorMessage}
				onRetry={original.isError ? () => void original.refetch() : undefined}
			/>
		);
	return (
		<ExamFocus enabled={!!quiz.examSettings?.monitorFocus}><QuizAttempt
			key={originalId}
			quiz={quiz}
			userId={user?.id}
			retryOfResultId={originalId}
		/></ExamFocus>
	);
}
function SoloContainer({ quizId, pinned }: { quizId?: number; pinned: string | null }) {
	const { user, isLoading } = useSession();
	const [params] = useSearchParams();
	const resume = params.get('resume') === '1';
	const [clearedPending, setClearedPending] = useState(false);
	const scopeKey = useMemo(
		() => buildSubmissionScopeKey({ quizId: quizId ?? 0 }),
		[quizId],
	);
	const pending = useMemo(
		() => (user?.id && quizId && !clearedPending ? loadPendingSubmission(user.id, scopeKey) : null),
		[user?.id, quizId, clearedPending, scopeKey],
	);
	const quizQuery = useQuizById(pending || isLoading ? undefined : quizId, pinned);
	const learner =
		user &&
		hasRole(user, 'Student') &&
		(!user.defaultPersona || user.defaultPersona === 'Student') &&
		quizQuery.data &&
		canResume(quizQuery.data)
			? user.id
			: undefined;
	const restored = useMemo(
		() =>
			resume && learner && quizQuery.data ? restorePractice(learner, quizQuery.data) : null,
		[resume, learner, quizQuery.data],
	);
	if (pending) {
		return (
			<PendingSubmissionRecoveryContainer
				entry={pending}
				onCleared={() => setClearedPending(true)}
				backLink={
					quizId ? (
						<Link to={APP_ROUTES.quizDetail(quizId)}>
							{localize('Back to quiz', 'Về bài trắc nghiệm')}
						</Link>
					) : undefined
				}
			/>
		);
	}
	if (quizQuery.isLoading || isLoading) {
		return <PageLoader />;
	}

	const quiz = quizQuery.data;
	if (quiz?.accessBlock) {
		const assigned = quiz.accessBlock === 'assignment';
		const login = quiz.accessBlock === 'login';
		return <section className="page-reading space-y-4">
			<h1 className="type-h2">{quiz.title}</h1>
			<p>{login ? localize('Sign in to take this exam.', 'Đăng nhập để làm bài thi.')
				: assigned ? localize('Open this exam from Assignments until answers are released.', 'Hãy làm đề này trong Bài tập cho đến khi đáp án được công bố.')
				: quiz.accessBlock === 'attempts' ? localize('No attempts remaining.', 'Bạn đã hết lượt làm bài.')
				: localize('This exam is not open.', 'Hiện chưa trong thời gian mở đề.')}</p>
			{assigned ? <Link to={APP_ROUTES.assignments}>{localize('Assignments', 'Bài tập')}</Link>
				: login ? <Link to={APP_ROUTES.login}>{localize('Sign in', 'Đăng nhập')}</Link>
				: <Button onClick={() => void quizQuery.refetch()}>{localize('Refresh', 'Tải lại')}</Button>}
		</section>;
	}
	if (resume && !quizQuery.isError && (!restored || String(quiz?.publishedId) !== pinned)) {
		return (
			<section className="page-data space-y-4">
				<h1 className="type-h2">
					{localize(
						'This practice draft is no longer available.',
						'Không thể tiếp tục bản nháp này.',
					)}
				</h1>
				<p>
					{localize(
						'The quiz changed or the draft expired.',
						'Đề đã thay đổi hoặc bản nháp đã hết hạn.',
					)}
				</p>
				<Button asChild>
					<Link to={APP_ROUTES.home}>{localize('Home', 'Trang chủ')}</Link>
				</Button>
				{quiz && (
					<Button asChild variant="outline">
						<Link to={APP_ROUTES.quizDetail(quiz.id)}>
							{localize('View current quiz', 'Xem bài hiện tại')}
						</Link>
					</Button>
				)}
			</section>
		);
	}
	if (
		quizQuery.isError ||
		!quiz ||
		quiz.questions.length === 0 ||
		(pinned !== null &&
			(quiz.id !== quizId || String(quiz.publishedId) !== pinned || !quiz.publishedId))
	) {
		return (
			<div className="page-data">
				<LoadError
					mode="page"
					title={M.loadErrorTitle}
					message={M.loadErrorMessage}
					onRetry={() => void quizQuery.refetch()}
				/>
			</div>
		);
	}

	return (
		<ExamFocus enabled={!!quiz.examSettings?.monitorFocus}><QuizAttempt
			key={[quiz.id, quiz.publishedId, learner, resume].join(':')}
			quiz={quiz}
			userId={user?.id}
			learner={learner}
			restored={learner ? restored : null}
		/></ExamFocus>
	);
}

export default TakeQuizContainer;
