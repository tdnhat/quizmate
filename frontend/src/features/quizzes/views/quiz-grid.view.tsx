import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { QUIZZES_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { QuizSummaryResponse } from '../models/response/quiz.response';
import { QuizCardView } from './quiz-card.view';

export interface QuizGridViewProps {
	quizzes: QuizSummaryResponse[];
	isLoading?: boolean;
	isError?: boolean;
	isNarrowing?: boolean;
	skeletonCount?: number;
	onRetry?: () => void;
	onClearFilters?: () => void;
}

export function QuizGridView({
	quizzes,
	isLoading = false,
	isError = false,
	isNarrowing = false,
	skeletonCount = 6,
	onRetry,
	onClearFilters,
}: QuizGridViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={QUIZZES_BROWSE_MESSAGES.loadErrorTitle}
				message={QUIZZES_BROWSE_MESSAGES.loadErrorMessage}
				onRetry={onRetry}
			/>
		);
	}

	if (isLoading) {
		return (
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{Array.from({ length: skeletonCount }).map((_, idx) => (
					<Skeleton key={idx} className="h-60 w-full rounded-xl" />
				))}
			</div>
		);
	}

	if (quizzes.length === 0) {
		return isNarrowing ? (
			<EmptyState
				variant="no-results"
				title={QUIZZES_BROWSE_MESSAGES.emptyNoResultsTitle}
				description={QUIZZES_BROWSE_MESSAGES.emptyNoResultsDescription}
				onClearFilters={onClearFilters}
			/>
		) : (
			<EmptyState
				variant="none-yet"
				title={QUIZZES_BROWSE_MESSAGES.emptyNoneTitle}
				description={QUIZZES_BROWSE_MESSAGES.emptyNoneDescription}
			/>
		);
	}

	return (
		<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{quizzes.map((quiz) => (
				<QuizCardView key={quiz.id} quiz={quiz} />
			))}
		</div>
	);
}
