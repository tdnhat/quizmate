import * as React from 'react';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Button } from './button';
import { IconButton } from './icon-button';

export interface ColumnDef<T> {
	key: string;
	header: string;
	align?: 'left' | 'right';
	cell: (row: T) => React.ReactNode;
}

export interface DataTableProps<T> {
	rows: T[];
	columns: ColumnDef<T>[];
	getRowKey: (row: T) => string | number;
	/** CR-07: Rendered as stacked cards below md (<768px) or lg (<1024px) when >5 columns. */
	renderMobileCard: (row: T) => React.ReactNode;
	header?: React.ReactNode;
	caption?: string;
	className?: string;
}

export function DataTable<T>({
	rows,
	columns,
	getRowKey,
	renderMobileCard,
	header,
	caption,
	className,
}: DataTableProps<T>) {
	const collapseAtLg = columns.length > 5;

	return (
		<div className={cn('rounded-md border border-border-subtle bg-surface-default overflow-hidden', className)}>
			{header && <div className="border-b border-border-subtle px-4 py-3">{header}</div>}

			{/* Desktop/Tablet table */}
			<div className={cn('overflow-x-auto', collapseAtLg ? 'hidden lg:block' : 'hidden md:block')}>
				<table className="w-full border-collapse text-left text-sm">
					{caption && <caption className="sr-only">{caption}</caption>}
					<thead className="bg-surface-subtle text-xs font-semibold text-text-subtle">
						<tr>
							{columns.map((col) => (
								<th
									key={col.key}
									scope="col"
									className={cn(
										'px-4 py-3 whitespace-nowrap border-b border-border-subtle',
										col.align === 'right' && 'text-right',
									)}
								>
									{col.header}
								</th>
							))}
						</tr>
					</thead>
					<tbody className="divide-y divide-border-subtle">
						{rows.map((row) => (
							<tr key={getRowKey(row)} className="hover:bg-surface-subtle/60 transition-colors">
								{columns.map((col) => (
									<td
										key={col.key}
										className={cn('px-4 py-3 align-middle text-text-default', col.align === 'right' && 'text-right')}
									>
										{col.cell(row)}
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>

			{/* Mobile / Narrow card list mode */}
			<div className={cn('divide-y divide-border-subtle', collapseAtLg ? 'lg:hidden' : 'md:hidden')}>
				{rows.map((row) => (
					<div key={getRowKey(row)} className="p-4">
						{renderMobileCard(row)}
					</div>
				))}
			</div>
		</div>
	);
}

export interface ListToolbarProps {
	search: string;
	onSearchChange: (next: string) => void;
	searchPlaceholder?: string;
	activeFilterCount?: number;
	onFilterClick?: () => void;
	filterButtonClassName?: string;
	filterChips?: Array<{ key: string; label: string; onRemove: () => void }>;
	onClearAll?: () => void;
	rightSlot?: React.ReactNode;
	framed?: boolean;
	className?: string;
}

/** CR-19: Standard list toolbar with search, filter trigger, active chips and clear-all. */
export function ListToolbar({
	search,
	onSearchChange,
	searchPlaceholder = 'Tìm kiếm...',
	activeFilterCount = 0,
	onFilterClick,
	filterButtonClassName,
	filterChips = [],
	onClearAll,
	rightSlot,
	framed = false,
	className,
}: ListToolbarProps) {
	return (
		<div
			className={cn(
				'flex flex-col gap-3',
				framed && 'rounded-container border border-border-subtle bg-surface-default p-4 shadow-card',
				className,
			)}
		>
			<div className="flex flex-wrap items-center justify-between gap-2.5">
				<div className="relative min-w-[200px] flex-1 max-w-sm">
					<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" aria-hidden="true" />
					<input
						type="search"
						value={search}
						onChange={(e) => onSearchChange(e.target.value)}
						placeholder={searchPlaceholder}
						className="min-h-[44px] w-full rounded-control border border-border-control bg-surface-default pl-9 pr-9 text-sm text-text-default placeholder:text-text-muted focus-visible:border-brand-default focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus-ring"
					/>
					{search && (
						<button
							type="button"
							aria-label="Xóa từ khóa tìm kiếm"
							onClick={() => onSearchChange('')}
							className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-sm text-text-muted hover:text-text-default cursor-pointer"
						>
							<X className="size-4" />
						</button>
					)}
				</div>
				<div className="flex flex-wrap items-center gap-2">
					{onFilterClick && (
						<Button variant="secondary" onClick={onFilterClick} className={filterButtonClassName}>
							<SlidersHorizontal className="size-4" aria-hidden="true" />
							<span>Bộ lọc</span>
							{activeFilterCount > 0 && (
								<span className="type-numeric rounded-full bg-brand-subtle px-1.5 py-0.5 text-xs font-semibold text-on-brand-subtle">
									{activeFilterCount}
								</span>
							)}
						</Button>
					)}
					{rightSlot}
				</div>
			</div>
			{filterChips.length > 0 && (
				<div className="flex flex-wrap items-center gap-2">
					{filterChips.map((chip) => (
						<button
							key={chip.key}
							type="button"
							onClick={chip.onRemove}
							className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-brand-default/30 bg-brand-subtle px-3 py-1 text-xs font-medium text-on-brand-subtle hover:bg-brand-subtle/80 cursor-pointer"
						>
							<span>{chip.label}</span>
							<X className="size-3.5" aria-hidden="true" />
						</button>
					))}
					{onClearAll && (
						<button
							type="button"
							onClick={onClearAll}
							className="text-xs font-medium text-brand-strong hover:underline cursor-pointer px-1"
						>
							Xóa bộ lọc
						</button>
					)}
				</div>
			)}
		</div>
	);
}

export interface PaginationProps {
	page: number;
	pageSize: number;
	totalItems: number;
	onPageChange: (nextPage: number) => void;
	onPageSizeChange?: (nextSize: number) => void;
}

function getPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
	if (total <= 5) return Array.from({ length: total }, (_, idx) => idx + 1);
	const pages: Array<number | 'ellipsis'> = [1];
	const start = Math.max(2, current - 1);
	const end = Math.min(total - 1, current + 1);
	if (start > 2) pages.push('ellipsis');
	for (let p = start; p <= end; p += 1) pages.push(p);
	if (end < total - 1) pages.push('ellipsis');
	pages.push(total);
	return pages;
}

export function Pagination({
	page,
	pageSize,
	totalItems,
	onPageChange,
	onPageSizeChange,
}: PaginationProps) {
	const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
	const pageItems = getPageNumbers(page, totalPages);
	return (
		<div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-sm text-text-subtle">
			<div className="flex flex-wrap items-center gap-2">
				<span className="type-numeric">
					Trang {page} / {totalPages} ({totalItems} mục)
				</span>
				{onPageSizeChange && (
					<select
						aria-label="Số dòng mỗi trang"
						value={pageSize}
						onChange={(e) => onPageSizeChange(Number(e.target.value))}
						className="min-h-[36px] rounded-sm border border-border-control bg-surface-default px-2 text-xs text-text-default cursor-pointer"
					>
						<option value={20}>20 / trang</option>
						<option value={50}>50 / trang</option>
						<option value={100}>100 / trang</option>
					</select>
				)}
			</div>
			<div className="flex flex-wrap items-center gap-1.5">
				<IconButton
					label="Trang trước"
					variant="secondary"
					disabled={page <= 1}
					disabledReason="Đang ở trang đầu tiên"
					onClick={() => onPageChange(page - 1)}
				>
					<ChevronLeft className="size-4" />
				</IconButton>
				<div className="hidden items-center gap-1.5 sm:flex" aria-label="Danh sách trang">
					{pageItems.map((item, idx) =>
						item === 'ellipsis' ? (
							<span key={`e-${idx}`} className="px-1 text-text-muted" aria-hidden="true">
								…
							</span>
						) : (
							<button
								key={item}
								type="button"
								aria-current={item === page ? 'page' : undefined}
								onClick={() => onPageChange(item)}
								className={cn(
									'flex size-9 items-center justify-center rounded-control type-numeric text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring',
									item === page
										? 'bg-brand-default text-on-brand-default shadow-card'
										: 'border border-border-control bg-surface-default text-text-default hover:bg-surface-subtle',
								)}
							>
								{item}
							</button>
						),
					)}
				</div>
				<IconButton
					label="Trang sau"
					variant="secondary"
					disabled={page >= totalPages}
					disabledReason="Đang ở trang cuối cùng"
					onClick={() => onPageChange(page + 1)}
				>
					<ChevronRight className="size-4" />
				</IconButton>
			</div>
		</div>
	);
}
