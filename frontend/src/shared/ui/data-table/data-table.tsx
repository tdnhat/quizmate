import type { KeyboardEvent, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { useIsMobile } from '@/shared/hooks/use-media-query';
import { Skeleton } from '../skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../table';

export interface ColumnConfig<T> {
	key: string;
	header: ReactNode;
	width?: string;
	align?: 'start' | 'center' | 'end';
	cell?: (row: T) => ReactNode;
	/**
	 * Place in the phone card layout: `title` and `actions` share the card's top row,
	 * `hidden` drops the column, anything else becomes a labelled line.
	 */
	cardRole?: 'title' | 'actions' | 'hidden';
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
	/** Below `md`, `cards` stacks each row as a card instead of a wide table. */
	mobileLayout?: 'table' | 'cards';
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
	mobileLayout = 'table',
	className,
}: DataTableProps<T>) {
	const isMobile = useIsMobile();

	if (!isLoading && rows.length === 0 && empty) {
		return <>{empty}</>;
	}

	const renderCell = (column: ColumnConfig<T>, row: T) =>
		column.cell ? column.cell(row) : String((row as Record<string, unknown>)[column.key] ?? '');

	if (isMobile && mobileLayout === 'cards') {
		const titleColumn = columns.find((column) => column.cardRole === 'title');
		const actionsColumn = columns.find((column) => column.cardRole === 'actions');
		const lineColumns = columns.filter((column) => !column.cardRole);

		return (
			<ul className={cn('space-y-3', className)}>
				{isLoading
					? Array.from({ length: Math.min(skeletonRows, 4) }).map((_, index) => (
							<li key={`skeleton-${index}`}>
								<Skeleton className="h-32 w-full rounded-lg" />
							</li>
						))
					: rows.map((row) => {
							const rowId = getRowId(row);
							const isBusy = busyRowIds?.has(rowId) ?? false;
							return (
								<li
									key={rowId}
									aria-busy={isBusy || undefined}
									className={cn(
										'rounded-lg border border-border-default bg-surface p-4',
										isBusy && 'pointer-events-none opacity-60',
									)}
								>
									{(titleColumn || actionsColumn) && (
										<div className="flex items-start justify-between gap-3">
											<div className="min-w-0 flex-1">
												{titleColumn && renderCell(titleColumn, row)}
											</div>
											{actionsColumn && (
												<div className="shrink-0">
													{renderCell(actionsColumn, row)}
												</div>
											)}
										</div>
									)}
									{lineColumns.length > 0 && (
										<dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2 text-sm">
											{lineColumns.map((column) => (
												<div key={column.key} className="contents">
													<dt className="text-text-muted">
														{column.header}
													</dt>
													<dd className="min-w-0">
														{renderCell(column, row)}
													</dd>
												</div>
											))}
										</dl>
									)}
								</li>
							);
						})}
			</ul>
		);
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
												{renderCell(column, row)}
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
