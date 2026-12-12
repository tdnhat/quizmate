import { cn } from '@/lib/cn';
import { ChevronLeft, ChevronRight } from '@/shared/icons';
import { Button } from '../button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../select';
import { UI_MESSAGES } from '../ui-messages.const';

export interface PaginationProps {
	page: number;
	pageSize: number;
	totalCount: number;
	onPageChange: (page: number) => void;
	onPageSizeChange?: (pageSize: number) => void;
	pageSizeOptions?: number[];
	className?: string;
}

const MAX_VISIBLE_PAGES = 5;

export function Pagination({
	page,
	pageSize,
	totalCount,
	onPageChange,
	onPageSizeChange,
	pageSizeOptions = [10, 20, 50],
	className,
}: PaginationProps) {
	if (totalCount <= pageSize && page === 1) {
		return null;
	}

	const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
	let startPage = Math.max(1, page - Math.floor(MAX_VISIBLE_PAGES / 2));
	const endPage = Math.min(totalPages, startPage + MAX_VISIBLE_PAGES - 1);
	if (endPage - startPage + 1 < MAX_VISIBLE_PAGES) {
		startPage = Math.max(1, endPage - MAX_VISIBLE_PAGES + 1);
	}

	const pages: number[] = [];
	for (let i = startPage; i <= endPage; i += 1) {
		pages.push(i);
	}

	const from = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
	const to = Math.min(totalCount, page * pageSize);

	return (
		<div
			className={cn(
				'flex flex-col items-center justify-between gap-3 pt-4 sm:flex-row',
				className,
			)}
		>
			<div className="flex flex-wrap items-center justify-center gap-3 text-sm text-text-secondary">
				<span>{UI_MESSAGES.pagination.summary(from, to, totalCount)}</span>
				{onPageSizeChange && (
					<Select
						value={String(pageSize)}
						onValueChange={(value) => onPageSizeChange(Number(value))}
					>
						<SelectTrigger
							className="h-8 w-[84px]"
							aria-label={UI_MESSAGES.pagination.rowsPerPage}
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{pageSizeOptions.map((option) => (
								<SelectItem key={option} value={String(option)}>
									{option}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				)}
			</div>

			<nav
				aria-label="Pagination"
				className="flex max-w-full flex-wrap items-center justify-center gap-1"
			>
				<Button
					type="button"
					variant="ghost"
					size="icon"
					className="h-8 w-8"
					disabled={page <= 1}
					onClick={() => onPageChange(Math.max(1, page - 1))}
					aria-label={UI_MESSAGES.pagination.previousPage}
				>
					<ChevronLeft className="h-4 w-4" aria-hidden="true" />
				</Button>

				{pages.map((pageNumber) => (
					<Button
						key={pageNumber}
						type="button"
						variant={pageNumber === page ? 'default' : 'ghost'}
						size="sm"
						className={cn(
							'h-8 min-w-8 px-2.5',
							pageNumber === page &&
								'bg-brand text-brand-foreground hover:bg-brand-hover',
						)}
						onClick={() => onPageChange(pageNumber)}
						aria-label={UI_MESSAGES.pagination.pageLabel(pageNumber)}
						aria-current={pageNumber === page ? 'page' : undefined}
					>
						{pageNumber}
					</Button>
				))}

				<Button
					type="button"
					variant="ghost"
					size="icon"
					className="h-8 w-8"
					disabled={page >= totalPages}
					onClick={() => onPageChange(Math.min(totalPages, page + 1))}
					aria-label={UI_MESSAGES.pagination.nextPage}
				>
					<ChevronRight className="h-4 w-4" aria-hidden="true" />
				</Button>
			</nav>
		</div>
	);
}
