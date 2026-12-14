import { DataTable, type ColumnConfig } from '@/shared/ui/data-table';
import { Pagination } from '@/shared/ui/pagination';
import { EmptyState } from '@/shared/ui/empty-state';
import { ADMIN_MESSAGES as M } from '../configurations/messages.const';
export function AdminTable<T extends { id: number | string }>({
	label,
	columns,
	rows,
	total,
	page,
	pageSize,
	onPageSize,
	onPage,
	onRowClick,
	empty,
}: {
	label: string;
	columns: ColumnConfig<T>[];
	rows: T[];
	total: number;
	page: number;
	onRowClick?: (row: T) => void;
	pageSize: number;
	onPageSize: (size: number) => void;
	onPage: (page: number) => void;
	empty: string;
}) {
	if (!total || (page - 1) * pageSize >= total)
		return (
			<EmptyState
				variant="none-yet"
				title={empty}
				action={page > 1 ? { label: M.first, onClick: () => onPage(1) } : undefined}
			/>
		);
	return (
		<>
			<section aria-label={label} className="min-w-0 space-y-2">
				<p className="text-sm text-text-secondary" role="status">
					{M.count(total)}
				</p>
				<DataTable
					caption={label}
					onRowClick={onRowClick}
					mobileLayout="cards"
					cardsBelow="lg"
					columns={columns}
					rows={rows}
					getRowId={(row) => row.id}
				/>
			</section>
			<Pagination
				compact
				page={page}
				pageSize={pageSize}
				totalCount={total}
				onPageChange={onPage}
				onPageSizeChange={onPageSize}
				pageSizeOptions={[20, 50, 100]}
			/>
		</>
	);
}
