import { cn } from '@/lib/cn';
import { ChevronLeft, ChevronRight } from '@/shared/icons';
import { buttonVariants } from '../button';
import {
	Pagination as Root,
	PaginationList,
	PaginationItem,
	PaginationPrevious,
	PaginationNext,
	PaginationLink,
} from '@ui-sdk/react/pagination';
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

			<Root
				page={page}
				pageCount={totalPages}
				onPageChange={onPageChange}
				aria-label="Pagination"
			>
				<PaginationList className="flex max-w-full flex-wrap items-center justify-center gap-1">
					<PaginationItem>
						<PaginationPrevious
							aria-label={UI_MESSAGES.pagination.previousPage}
							className={buttonVariants({ variant: 'ghost', size: 'icon' })}
						>
							<ChevronLeft aria-hidden="true" />
						</PaginationPrevious>
					</PaginationItem>
					{pages.map((n) => (
						<PaginationItem key={n}>
							<PaginationLink
								page={n}
								aria-label={UI_MESSAGES.pagination.pageLabel(n)}
								className={cn(
									buttonVariants({
										variant: n === page ? 'default' : 'ghost',
										size: 'sm',
									}),
									'min-w-8 px-2.5',
								)}
							>
								{n}
							</PaginationLink>
						</PaginationItem>
					))}
					<PaginationItem>
						<PaginationNext
							aria-label={UI_MESSAGES.pagination.nextPage}
							className={buttonVariants({ variant: 'ghost', size: 'icon' })}
						>
							<ChevronRight aria-hidden="true" />
						</PaginationNext>
					</PaginationItem>
				</PaginationList>
			</Root>
		</div>
	);
}
