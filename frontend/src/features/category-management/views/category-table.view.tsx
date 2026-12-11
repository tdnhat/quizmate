import { type ColumnConfig, DataTable } from '@/shared/ui/data-table';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { CATEGORY_LIST_MESSAGES } from '../configurations/messages.const';
import type { CategoryResponse } from '../models/response/category.response';

export interface CategoryTableViewProps {
	columns: ColumnConfig<CategoryResponse>[];
	rows: CategoryResponse[];
	isLoading: boolean;
	isError: boolean;
	isNarrowing: boolean;
	busyRowIds: Set<number>;
	onRetry: () => void;
	onCreate: () => void;
	onClearFilters: () => void;
}

export function CategoryTableView({
	columns,
	rows,
	isLoading,
	isError,
	isNarrowing,
	busyRowIds,
	onRetry,
	onCreate,
	onClearFilters,
}: CategoryTableViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={CATEGORY_LIST_MESSAGES.loadErrorTitle}
				message={CATEGORY_LIST_MESSAGES.loadErrorMessage}
				onRetry={onRetry}
			/>
		);
	}

	return (
		<DataTable
			columns={columns}
			rows={rows}
			getRowId={(row) => row.id}
			isLoading={isLoading}
			busyRowIds={busyRowIds}
			empty={
				isNarrowing ? (
					<EmptyState
						variant="no-results"
						title={CATEGORY_LIST_MESSAGES.emptyNoResultsTitle}
						description={CATEGORY_LIST_MESSAGES.emptyNoResultsDescription}
						onClearFilters={onClearFilters}
					/>
				) : (
					<EmptyState
						variant="none-yet"
						title={CATEGORY_LIST_MESSAGES.emptyNoneTitle}
						description={CATEGORY_LIST_MESSAGES.emptyNoneDescription}
						action={{
							label: CATEGORY_LIST_MESSAGES.createButton,
							onClick: onCreate,
						}}
					/>
				)
			}
		/>
	);
}
