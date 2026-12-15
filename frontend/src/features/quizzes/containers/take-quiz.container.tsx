import { useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { parseEntityId } from '@/lib/entity-id';
import { useSession } from '@/shared/auth/use-session';
import { LoadError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';
import { TAKE_QUIZ_MESSAGES as M } from '../configurations/messages.const';
import { useQuizById, useResultById } from '../hooks/quizzes.queries';
import { validSoloSource } from '../utils/arcade.utility';
import { retryQuiz } from '../utils/retry.utility';
import { QuizAttempt } from './quiz-attempt.container';
import { SoloPilot } from './solo-pilot.container';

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
	const quizQuery = useQuizById(quizId, pinned);
	if (quizQuery.isLoading) {
		return <PageLoader />;
	}

	const quiz = quizQuery.data;
	const pilotBuild = pinned === null && import.meta.env.VITE_ARCADE_PILOT === 'true';
	if (
		quizQuery.isError ||
		!quiz ||
		quiz.questions.length === 0 ||
		(pilotBuild && !validSoloSource(quiz)) ||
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

	if (pilotBuild) return <SoloPilot key={quiz.id} quiz={quiz} />;
	return <QuizAttempt key={quiz.id} quiz={quiz} />;
}

export default TakeQuizContainer;
