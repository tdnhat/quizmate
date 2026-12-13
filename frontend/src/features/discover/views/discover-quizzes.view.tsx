import { QuizCardView, type QuizSummaryResponse } from '@/features/quizzes';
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
			<div className="compact-grid">
				{Array.from({ length: 6 }).map((_, idx) => (
					<Skeleton key={idx} className="h-36 w-full rounded-container" />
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
		<div className="compact-grid">
			{quizzes.map((quiz) => (
				<QuizCardView key={quiz.id} quiz={quiz} />
			))}
		</div>
	);
}
