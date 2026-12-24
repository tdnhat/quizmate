import type { SubjectResponse } from '@/features/curriculum';
import { type ColumnConfig, DataTable } from '@/shared/ui/data-table';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { SUBJECT_LIST_MESSAGES } from '../configurations/messages.const';

export interface SubjectTableViewProps {
	columns: ColumnConfig<SubjectResponse>[];
	rows: SubjectResponse[];
	isLoading: boolean;
	isError: boolean;
	isNarrowing: boolean;
	busyRowIds: Set<number>;
	onRetry: () => void;
	onCreate: () => void;
	onClearFilters: () => void;
}

export function SubjectTableView({
	columns,
	rows,
	isLoading,
	isError,
	isNarrowing,
	busyRowIds,
	onRetry,
	onCreate,
	onClearFilters,
}: SubjectTableViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={SUBJECT_LIST_MESSAGES.loadErrorTitle}
				message={SUBJECT_LIST_MESSAGES.loadErrorMessage}
				onRetry={onRetry}
			/>
		);
	}

	return (
		<DataTable
			cardsBelow="lg"
			className="max-lg:[&_dl]:flex max-lg:[&_dl]:flex-wrap max-lg:[&_dl]:items-center max-lg:[&_dl]:gap-2 max-lg:[&_dt]:sr-only max-lg:[&_li]:p-3"
			columns={columns}
			rows={rows}
			getRowId={(row) => row.id}
			isLoading={isLoading}
			busyRowIds={busyRowIds}
			mobileLayout="cards"
			empty={
				isNarrowing ? (
					<EmptyState
						variant="no-results"
						title={SUBJECT_LIST_MESSAGES.emptyNoResultsTitle}
						description={SUBJECT_LIST_MESSAGES.emptyNoResultsDescription}
						onClearFilters={onClearFilters}
					/>
				) : (
					<EmptyState
						variant="none-yet"
						title={SUBJECT_LIST_MESSAGES.emptyNoneTitle}
						description={SUBJECT_LIST_MESSAGES.emptyNoneDescription}
						action={{
							label: SUBJECT_LIST_MESSAGES.createButton,
							onClick: onCreate,
						}}
					/>
				)
			}
		/>
	);
}
