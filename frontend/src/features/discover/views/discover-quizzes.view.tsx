import { BrowseQuizCardContainer, type QuizSummaryResponse } from '@/features/quizzes';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { DISCOVER_MESSAGES } from '../configurations/messages.const';

export interface DiscoverQuizzesViewProps {
	quizzes: QuizSummaryResponse[];
	isLoading: boolean;
	isError: boolean;
	onRetry: () => void;
}

export function DiscoverQuizzesView({
	quizzes,
	isLoading,
	isError,
	onRetry,
}: DiscoverQuizzesViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={DISCOVER_MESSAGES.quizzesLoadErrorTitle}
				message={DISCOVER_MESSAGES.quizzesLoadErrorMessage}
				onRetry={onRetry}
			/>
		);
	}

	if (isLoading) {
		return (
			<div className="quiz-grid">
				{Array.from({ length: 6 }).map((_, idx) => (
					<Skeleton key={idx} className="aspect-video w-full rounded-2xl pb-32 box-content" />
				))}
			</div>
		);
	}

	if (quizzes.length === 0) {
		return (
			<EmptyState
				variant="none-yet"
				title={DISCOVER_MESSAGES.quizzesEmptyTitle}
				description={DISCOVER_MESSAGES.quizzesEmptyDescription}
			/>
		);
	}

	return (
		<div className="quiz-grid">
			{quizzes.map((quiz) => (
				<BrowseQuizCardContainer key={quiz.id} quiz={quiz} />
			))}
		</div>
	);
}
