import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { parseEntityId } from '@/lib/entity-id';
import { hasRole } from '@/shared/auth/permissions';
import { APP_ROUTES } from '@/config/app-routes';
import { localize } from '@/lib/language';
import { Button } from '@/shared/ui/button';
import { canResume, restorePractice } from '../utils/practice-draft.utility';
import { useSession } from '@/shared/auth/use-session';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { TAKE_QUIZ_MESSAGES as M } from '../configurations/messages.const';
import { useQuizById, useResultById } from '../hooks/quizzes.queries';
import { retryQuiz } from '../utils/retry.utility';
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
	const { user } = useSession();
	const original = useResultById(originalId);
	const quiz = useMemo(
		() =>
			original.data && original.data.id === originalId && original.data.quiz.id === quizId
				? retryQuiz(original.data, user?.id)
				: undefined,
		[original.data, originalId, quizId, user?.id],
	);
	if (original.isLoading) return <PageLoader />;
	if (!quiz || !originalId)
		return (
			<LoadError
				mode="page"
				title={M.loadErrorTitle}
				message={M.loadErrorMessage}
				onRetry={original.isError ? () => void original.refetch() : undefined}
			/>
		);
	return <QuizAttempt key={originalId} quiz={quiz} retryOfResultId={originalId} />;
}
function SoloContainer({ quizId, pinned }: { quizId?: number; pinned: string | null }) {
	const { user, isLoading } = useSession();
	const [params] = useSearchParams();
	const resume = params.get('resume') === '1';
	const quizQuery = useQuizById(quizId, pinned);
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
	if (quizQuery.isLoading || isLoading) {
		return <PageLoader />;
	}

	const quiz = quizQuery.data;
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
		<QuizAttempt
			key={[quiz.id, quiz.publishedId, learner, resume].join(':')}
			quiz={quiz}
			learner={learner}
			restored={learner ? restored : null}
		/>
	);
}

export default TakeQuizContainer;
