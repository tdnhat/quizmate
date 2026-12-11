import { QuizCardView, type QuizSummaryResponse } from '@/features/quizzes';
import { Bookmark } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { LIBRARY_MESSAGES } from '../configurations/messages.const';

export interface SavedQuizzesTabViewProps {
	quizzes: QuizSummaryResponse[];
	isLoading: boolean;
	isError: boolean;
	onRetry: () => void;
	onUnsave: (quizId: number) => void;
}

export function SavedQuizzesTabView({
	quizzes,
	isLoading,
	isError,
	onRetry,
	onUnsave,
}: SavedQuizzesTabViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={LIBRARY_MESSAGES.saved.loadErrorTitle}
				message={LIBRARY_MESSAGES.saved.loadErrorMessage}
				onRetry={onRetry}
			/>
		);
	}

	if (isLoading) {
		return (
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{Array.from({ length: 6 }).map((_, idx) => (
					<Skeleton key={idx} className="h-60 w-full rounded-xl" />
				))}
			</div>
		);
	}

	if (quizzes.length === 0) {
		return (
			<EmptyState
				variant="none-yet"
				icon={Bookmark}
				title={LIBRARY_MESSAGES.saved.emptyTitle}
				description={LIBRARY_MESSAGES.saved.emptyDescription}
			/>
		);
	}

	return (
		<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{quizzes.map((quiz) => (
				<QuizCardView
					key={quiz.id}
					quiz={quiz}
					actions={
						<Button
							type="button"
							variant="ghost"
							size="icon"
							className="h-7 w-7 text-brand"
							aria-label={LIBRARY_MESSAGES.saved.unsaveButton}
							onClick={() => onUnsave(quiz.id)}
						>
							<Bookmark className="h-4 w-4 fill-current" aria-hidden="true" />
						</Button>
					}
				/>
			))}
		</div>
	);
}
