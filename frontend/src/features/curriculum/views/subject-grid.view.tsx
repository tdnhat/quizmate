import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { SUBJECTS_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { SubjectResponse } from '../models/response/curriculum.response';
import { SubjectCardView } from './subject-card.view';

export interface SubjectGridViewProps {
	subjects: SubjectResponse[];
	studioActions?: boolean;
	hideGrade?: boolean;
	isLoading?: boolean;
	isError?: boolean;
	isNarrowing?: boolean;
	skeletonCount?: number;
	onRetry?: () => void;
	onClearFilters?: () => void;
}

export function SubjectGridView({
	subjects,
	studioActions,
	hideGrade,
	isLoading = false,
	isError = false,
	isNarrowing = false,
	skeletonCount = 6,
	onRetry,
	onClearFilters,
}: SubjectGridViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={SUBJECTS_BROWSE_MESSAGES.loadErrorTitle}
				message={SUBJECTS_BROWSE_MESSAGES.loadErrorMessage}
				onRetry={onRetry}
			/>
		);
	}

	if (isLoading) {
		return (
			<div className="compact-grid">
				{Array.from({ length: skeletonCount }).map((_, idx) => (
					<Skeleton key={idx} className="h-36 w-full rounded-container" />
				))}
			</div>
		);
	}

	if (subjects.length === 0) {
		return isNarrowing ? (
			<EmptyState
				variant="no-results"
				title={SUBJECTS_BROWSE_MESSAGES.emptyNoResultsTitle}
				description={SUBJECTS_BROWSE_MESSAGES.emptyNoResultsDescription}
				onClearFilters={onClearFilters}
			/>
		) : (
			<EmptyState
				variant="none-yet"
				title={SUBJECTS_BROWSE_MESSAGES.emptyNoneTitle}
				description={SUBJECTS_BROWSE_MESSAGES.emptyNoneDescription}
			/>
		);
	}

	return (
		<div
			className={studioActions ? 'grid gap-4 md:grid-cols-2 xl:grid-cols-3' : 'compact-grid'}
		>
			{subjects.map((subject) => (
				<SubjectCardView
					studioActions={studioActions}
					key={subject.id}
					subject={subject}
					hideGrade={hideGrade}
				/>
			))}
		</div>
	);
}
