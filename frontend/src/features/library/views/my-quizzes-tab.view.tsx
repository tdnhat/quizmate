import { QuizCardView, QuizStatusBadge, type QuizSummaryResponse } from '@/features/quizzes';
import { Archive, ArchiveRestore, Copy, Globe, Lock, Pencil, Radio, Trash2 } from '@/shared/icons';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { RowActions, type RowActionItem } from '@/shared/ui/row-actions';
import { Skeleton } from '@/shared/ui/skeleton';
import { StatusBadge } from '@/shared/ui/status-badge';
import { LIBRARY_MESSAGES } from '../configurations/messages.const';

export interface MyQuizzesTabViewProps {
	quizzes: QuizSummaryResponse[];
	isLoading: boolean;
	isError: boolean;
	isNarrowing: boolean;
	onRetry: () => void;
	onClearFilters: () => void;
	onEdit: (quiz: QuizSummaryResponse) => void;
	onHost: (quiz: QuizSummaryResponse) => void;
	onToggleVisibility: (quiz: QuizSummaryResponse) => void;
	onDuplicate: (quiz: QuizSummaryResponse) => void;
	onArchive: (quiz: QuizSummaryResponse) => void;
	onReactivate: (quiz: QuizSummaryResponse) => void;
	onDelete: (quiz: QuizSummaryResponse) => void;
}

export function MyQuizzesTabView({
	quizzes,
	isLoading,
	isError,
	isNarrowing,
	onRetry,
	onClearFilters,
	onEdit,
	onHost,
	onToggleVisibility,
	onDuplicate,
	onArchive,
	onReactivate,
	onDelete,
}: MyQuizzesTabViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={LIBRARY_MESSAGES.mine.loadErrorTitle}
				message={LIBRARY_MESSAGES.mine.loadErrorMessage}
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
		return isNarrowing ? (
			<EmptyState
				variant="no-results"
				title={LIBRARY_MESSAGES.mine.emptyNoResultsTitle}
				description={LIBRARY_MESSAGES.mine.emptyNoResultsDescription}
				onClearFilters={onClearFilters}
			/>
		) : (
			<EmptyState
				variant="none-yet"
				title={LIBRARY_MESSAGES.mine.emptyNoneTitle}
				description={LIBRARY_MESSAGES.mine.emptyNoneDescription}
			/>
		);
	}

	return (
		<div className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-3">
			{quizzes.map((quiz) => {
				const isArchived = quiz.status === 'Archived';
				const items: RowActionItem[] = [
					{
						key: 'edit',
						label: LIBRARY_MESSAGES.mine.actions.edit,
						icon: Pencil,
						onSelect: () => onEdit(quiz),
					},
					{
						key: 'host',
						label: LIBRARY_MESSAGES.mine.actions.host,
						icon: Radio,
						disabled: quiz.status !== 'Published',
						disabledReason: LIBRARY_MESSAGES.mine.actions.hostDisabled,
						onSelect: () => onHost(quiz),
					},
					{
						key: 'visibility',
						label: quiz.isPublic
							? LIBRARY_MESSAGES.mine.actions.makePrivate
							: LIBRARY_MESSAGES.mine.actions.makePublic,
						icon: quiz.isPublic ? Lock : Globe,
						onSelect: () => onToggleVisibility(quiz),
					},
					{
						key: 'duplicate',
						label: LIBRARY_MESSAGES.mine.actions.duplicate,
						icon: Copy,
						onSelect: () => onDuplicate(quiz),
					},
					isArchived
						? {
								key: 'reactivate',
								label: LIBRARY_MESSAGES.mine.actions.reactivate,
								icon: ArchiveRestore,
								onSelect: () => onReactivate(quiz),
							}
						: {
								key: 'archive',
								label: LIBRARY_MESSAGES.mine.actions.archive,
								icon: Archive,
								onSelect: () => onArchive(quiz),
							},
					{
						key: 'delete',
						label: LIBRARY_MESSAGES.mine.actions.delete,
						icon: Trash2,
						tone: 'danger',
						onSelect: () => onDelete(quiz),
					},
				];

				return (
					<QuizCardView
						heading="h2"
						key={quiz.id}
						quiz={quiz}
						layout="library"
						actions={
							<div
								data-studio-row={quiz.id}
								className="flex min-w-0 flex-wrap items-center justify-end gap-1"
							>
								<QuizStatusBadge status={quiz.status} />
								{quiz.status === 'Published' && quiz.hasUnpublishedChanges && (
									<StatusBadge tone="warning">
										{LIBRARY_MESSAGES.mine.unpublishedBadge}
									</StatusBadge>
								)}
								<StatusBadge tone={quiz.isPublic ? 'info' : 'neutral'}>
									{quiz.isPublic
										? LIBRARY_MESSAGES.mine.publicBadge
										: LIBRARY_MESSAGES.mine.privateBadge}
								</StatusBadge>
								<RowActions
									ariaLabel={LIBRARY_MESSAGES.mine.rowActionsAriaLabel(
										quiz.title,
									)}
									items={items}
								/>
							</div>
						}
					/>
				);
			})}
		</div>
	);
}
