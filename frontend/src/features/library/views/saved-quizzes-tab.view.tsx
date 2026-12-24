import { APP_ROUTES } from '@/config/app-routes';
import { Button } from '@/shared/ui/button';
import { localize } from '@/lib/language';
import { QuizCardView, type QuizSummaryResponse } from '@/features/quizzes';
import { Bookmark } from '@/shared/icons';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { LIBRARY_MESSAGES } from '../configurations/messages.const';

export interface SavedQuizzesTabViewProps {
	quizzes: QuizSummaryResponse[];
	isLoading: boolean;
	isError: boolean;
	onRetry: () => void;
	pending: boolean;
	onUnsave: (quiz: QuizSummaryResponse) => void;
}

export function SavedQuizzesTabView({
	quizzes,
	isLoading,
	isError,
	onRetry,
	pending,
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
			<div className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-3">
				{Array.from({ length: 6 }).map((_, idx) => (
					<Skeleton key={idx} className="h-28 w-full rounded-container" />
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
				action={{
					label: LIBRARY_MESSAGES.saved.browseButton,
					to: APP_ROUTES.quizzes,
				}}
			/>
		);
	}

	return (
		<div className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-3">
			{quizzes.map((quiz) => (
				<QuizCardView
					heading="h2"
					key={quiz.id}
					quiz={quiz}
					layout="saved"
					actions={
						<Button
							type="button"
							variant="outline"
							size="sm"
							aria-label={LIBRARY_MESSAGES.saved.unsaveButton}
							disabled={pending}
							onClick={() => onUnsave(quiz)}
						>
							{localize('Remove', 'Bỏ lưu')}
						</Button>
					}
				/>
			))}
		</div>
	);
}
