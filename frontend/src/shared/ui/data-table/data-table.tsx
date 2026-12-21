import type { KeyboardEvent, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { Skeleton } from '../skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../table';

export interface ColumnConfig<T> {
	key: string;
	header: ReactNode;
	width?: string;
	align?: 'start' | 'center' | 'end';
	cell?: (row: T) => ReactNode;
	/** Unassigned columns become labelled metadata. Use link only for single-link rows. */
	cardRole?: 'title' | 'actions' | 'status' | 'link' | 'hidden';
}

export interface DataTableProps<T> {
	caption?: string;
	columns: ColumnConfig<T>[];
	rows: T[];
	getRowId: (row: T) => number | string;
	isLoading?: boolean;
	skeletonRows?: number;
	empty?: ReactNode;
	onRowClick?: (row: T) => void;
	busyRowIds?: Set<number | string>;
	/** Below the selected breakpoint, use a list by default. Clickable table rows retain their keyboard handler. */
	mobileLayout?: 'table' | 'cards';
	cardsBelow?: 'md' | 'lg';
	className?: string;
}

const ALIGN_CLASSES: Record<'start' | 'center' | 'end', string> = {
	start: 'text-left',
	center: 'text-center',
	end: 'text-right',
};

export function DataTable<T>({
	caption,
	columns,
	rows,
	getRowId,
	isLoading = false,
	skeletonRows = 8,
	empty,
	onRowClick,
	busyRowIds,
	cardsBelow = 'md',
	mobileLayout = onRowClick ? 'table' : 'cards',
	className,
}: DataTableProps<T>) {
	const isNarrow = useMediaQuery(
		cardsBelow === 'lg' ? '(max-width: 1023px)' : '(max-width: 767px)',
	);

	if (!isLoading && rows.length === 0 && empty) {
		return <>{empty}</>;
	}

	const renderCell = (column: ColumnConfig<T>, row: T) =>
		column.cell ? column.cell(row) : String((row as Record<string, unknown>)[column.key] ?? '');

	if (isNarrow && mobileLayout === 'cards') {
		const titleColumn = columns.find((column) => column.cardRole === 'title');
		const actionsColumn = columns.find((column) => column.cardRole === 'actions');
		const statusColumn = columns.find((column) => column.cardRole === 'status');
		const linkColumn = columns.find((column) => column.cardRole === 'link');
		const lineColumns = columns.filter((column) => !column.cardRole);

		return (
			<ul
				aria-busy={isLoading || undefined}
				className={cn(
					'divide-y divide-border-default embedded-panel rounded-lg border border-border-default bg-surface',
					className,
				)}
			>
				{isLoading
					? Array.from({ length: Math.min(skeletonRows, 4) }).map((_, index) => (
							<li key={`skeleton-${index}`} className="p-4">
								<Skeleton className="h-28 w-full rounded-lg" />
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
										'relative min-w-0 space-y-2 p-4 text-sm wrap-anywhere',
										isBusy && 'pointer-events-none opacity-60',
									)}
								>
									{(titleColumn || actionsColumn) && (
										<div className="flex items-start justify-between gap-3">
											<div className="min-w-0 flex-1 font-semibold text-text-primary">
												{titleColumn && renderCell(titleColumn, row)}
											</div>
											{actionsColumn && (
												<div className="shrink-0">
													{renderCell(actionsColumn, row)}
												</div>
											)}
										</div>
									)}
									{statusColumn && (
										<div>
											<span className="sr-only">{statusColumn.header} </span>
											{renderCell(statusColumn, row)}
										</div>
									)}
									{lineColumns.length > 0 && (
										<dl className="grid grid-cols-[fit-content(42%)_minmax(0,1fr)] gap-x-4 gap-y-1">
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
									{linkColumn && (
										<div className="[&_a]:min-h-11 [&_a]:after:absolute [&_a]:after:inset-0">
											{renderCell(linkColumn, row)}
										</div>
									)}
								</li>
							);
						})}
			</ul>
		);
	}

	const handleRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, row: T) => {
		if (!onRowClick || event.target !== event.currentTarget) return;
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			onRowClick(row);
		}
	};

	return (
		<div
			className={cn(
				'min-w-0 max-w-full embedded-panel rounded-lg border border-border-default bg-surface',
				className,
			)}
		>
			<Table scrollLabel={caption} aria-busy={isLoading || undefined}>
				{caption && <caption className="sr-only">{caption}</caption>}
				<TableHeader>
					<TableRow>
						{columns.map((column) => (
							<TableHead
								scope="col"
								key={column.key}
								style={column.width ? { width: column.width } : undefined}
								className={cn(
									'whitespace-normal wrap-anywhere',
									ALIGN_CLASSES[column.align ?? 'start'],
								)}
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
										onClick={
											isClickable
												? (event) => {
														if (
															event.target instanceof Element &&
															event.target.closest(
																'a,button,input,label,select,textarea,[role="checkbox"],[role="button"],[role="link"]',
															)
														)
															return;
														onRowClick?.(row);
													}
												: undefined
										}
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
										{columns.map((column) =>
											column.cardRole === 'title' ? (
												<th
													key={column.key}
													scope="row"
													className="p-2 text-left font-medium wrap-anywhere"
												>
													{renderCell(column, row)}
												</th>
											) : (
												<TableCell
													key={column.key}
													className={cn(
														'whitespace-normal wrap-anywhere',
														ALIGN_CLASSES[column.align ?? 'start'],
													)}
												>
													{renderCell(column, row)}
												</TableCell>
											),
										)}
									</TableRow>
								);
							})}
				</TableBody>
			</Table>
		</div>
	);
}
