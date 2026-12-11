import type { KeyboardEvent, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Skeleton } from '../skeleton';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '../table';

export interface ColumnConfig<T> {
	key: string;
	header: ReactNode;
	width?: string;
	align?: 'start' | 'center' | 'end';
	cell?: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
	columns: ColumnConfig<T>[];
	rows: T[];
	getRowId: (row: T) => number | string;
	isLoading?: boolean;
	skeletonRows?: number;
	empty?: ReactNode;
	onRowClick?: (row: T) => void;
	busyRowIds?: Set<number | string>;
	className?: string;
}

const ALIGN_CLASSES: Record<'start' | 'center' | 'end', string> = {
	start: 'text-left',
	center: 'text-center',
	end: 'text-right',
};

export function DataTable<T>({
	columns,
	rows,
	getRowId,
	isLoading = false,
	skeletonRows = 8,
	empty,
	onRowClick,
	busyRowIds,
	className,
}: DataTableProps<T>) {
	if (!isLoading && rows.length === 0 && empty) {
		return <>{empty}</>;
	}

	const handleRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, row: T) => {
		if (!onRowClick) return;
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			onRowClick(row);
		}
	};

	return (
		<div className={cn('rounded-lg border border-border-default bg-surface', className)}>
			<Table>
				<TableHeader>
					<TableRow>
						{columns.map((column) => (
							<TableHead
								key={column.key}
								style={column.width ? { width: column.width } : undefined}
								className={ALIGN_CLASSES[column.align ?? 'start']}
							>
								{column.header}
							</TableHead>
						))}
					</TableRow>
				</TableHeader>
				<TableBody>
					{isLoading
						? Array.from({ length: skeletonRows }).map((_, rowIndex) => (
								<TableRow key={`skeleton-${rowIndex}`}>
									{columns.map((column) => (
										<TableCell key={column.key}>
											<Skeleton className="h-4 w-full" />
										</TableCell>
									))}
								</TableRow>
							))
						: rows.map((row) => {
								const rowId = getRowId(row);
								const isBusy = busyRowIds?.has(rowId) ?? false;
								const isClickable = Boolean(onRowClick) && !isBusy;

								return (
									<TableRow
										key={rowId}
										tabIndex={isClickable ? 0 : undefined}
										onClick={isClickable ? () => onRowClick?.(row) : undefined}
										onKeyDown={
											isClickable
												? (event) => handleRowKeyDown(event, row)
												: undefined
										}
										aria-busy={isBusy || undefined}
										className={cn(
											isClickable && 'cursor-pointer',
											isBusy && 'pointer-events-none opacity-60',
										)}
									>
										{columns.map((column) => (
											<TableCell
												key={column.key}
												className={ALIGN_CLASSES[column.align ?? 'start']}
											>
												{column.cell
													? column.cell(row)
													: String(
															(row as Record<string, unknown>)[
																column.key
															] ?? '',
														)}
											</TableCell>
										))}
									</TableRow>
								);
							})}
				</TableBody>
			</Table>
		</div>
	);
}
