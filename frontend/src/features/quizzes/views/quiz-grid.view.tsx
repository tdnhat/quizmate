import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { QUIZZES_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { QuizSummaryResponse } from '../models/response/quiz.response';
import { BrowseQuizCardContainer } from '../containers/browse-quiz-card.container';

export interface QuizGridViewProps {
	quizzes: QuizSummaryResponse[];
	heading?: 'h2' | 'h3';
	isLoading?: boolean;
	isError?: boolean;
	isNarrowing?: boolean;
	skeletonCount?: number;
	onRetry?: () => void;
	onClearFilters?: () => void;
}

export function QuizGridView({
	quizzes,
	heading,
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
			<div className="quiz-grid">
				{Array.from({ length: skeletonCount }).map((_, idx) => (
					<Skeleton key={idx} className="aspect-video w-full rounded-2xl pb-32 box-content" />
				))}
			</div>
		);
	}

	if (quizzes.length === 0) {
		return isNarrowing ? (
			<EmptyState
				heading={heading}
				variant="no-results"
				title={QUIZZES_BROWSE_MESSAGES.emptyNoResultsTitle}
				description={QUIZZES_BROWSE_MESSAGES.emptyNoResultsDescription}
				onClearFilters={onClearFilters}
			/>
		) : (
			<EmptyState
				heading={heading}
				variant="none-yet"
				title={QUIZZES_BROWSE_MESSAGES.emptyNoneTitle}
				description={QUIZZES_BROWSE_MESSAGES.emptyNoneDescription}
			/>
		);
	}

	return (
		<div className="quiz-grid">
			{quizzes.map((quiz) => (
				<BrowseQuizCardContainer heading={heading} key={quiz.id} quiz={quiz} />
			))}
		</div>
	);
}
