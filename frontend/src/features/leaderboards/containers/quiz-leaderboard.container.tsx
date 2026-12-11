import { useSession } from '@/shared/auth/use-session';
import { useQuizLeaderboard } from '../hooks/leaderboards.queries';
import { QuizLeaderboardView } from '../views/quiz-leaderboard.view';

export interface QuizLeaderboardContainerProps {
	quizId: number;
	top?: number;
}

export function QuizLeaderboardContainer({ quizId, top = 10 }: QuizLeaderboardContainerProps) {
	const { user, isAuthenticated } = useSession();
	const { query, isLive } = useQuizLeaderboard(quizId, isAuthenticated, top);

	if (!isAuthenticated) {
		return null;
	}

	return (
		<QuizLeaderboardView
			data={query.data}
			currentUserId={user?.id}
			isLoading={query.isLoading}
			isError={query.isError}
			isLive={isLive}
			onRetry={() => void query.refetch()}
		/>
	);
}
