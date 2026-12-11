import { useEffect, useState } from 'react';
import { Filter } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/shared/ui/select';
import { CATEGORY_FILTER_MESSAGES } from '../configurations/messages.const';
import type { CategoryResponse } from '../models/response/category.response';
import {
	countActiveCategoryFilters,
	type CategoryFilterState,
} from '../models/view/category-filter.model';

export interface CategoryFilterPopoverViewProps {
	filter: CategoryFilterState;
	rootCategories: CategoryResponse[];
	onApply: (patch: Pick<CategoryFilterState, 'isActive' | 'isFeatured' | 'parentCategoryId'>) => void;
	onReset: () => void;
}

function toTriStateString(value: boolean | undefined): string {
	if (value === true) return 'true';
	if (value === false) return 'false';
	return 'all';
}

function fromTriStateString(value: string): boolean | undefined {
	if (value === 'true') return true;
	if (value === 'false') return false;
	return undefined;
}

export function CategoryFilterPopoverView({
	filter,
	rootCategories,
	onApply,
	onReset,
}: CategoryFilterPopoverViewProps) {
	const [open, setOpen] = useState(false);
	const [statusValue, setStatusValue] = useState(toTriStateString(filter.isActive));
	const [featuredValue, setFeaturedValue] = useState(toTriStateString(filter.isFeatured));
	const [parentValue, setParentValue] = useState(
		filter.parentCategoryId ? String(filter.parentCategoryId) : 'all',
	);

	useEffect(() => {
		if (!open) return;
		setStatusValue(toTriStateString(filter.isActive));
		setFeaturedValue(toTriStateString(filter.isFeatured));
		setParentValue(filter.parentCategoryId ? String(filter.parentCategoryId) : 'all');
	}, [open, filter.isActive, filter.isFeatured, filter.parentCategoryId]);

	const activeCount = countActiveCategoryFilters(filter);

	const handleApply = () => {
		onApply({
			isActive: fromTriStateString(statusValue),
			isFeatured: fromTriStateString(featuredValue),
			parentCategoryId: parentValue === 'all' ? undefined : Number(parentValue),
		});
		setOpen(false);
	};

	const handleReset = () => {
		onReset();
		setOpen(false);
	};

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button type="button" variant="outline" className="gap-2">
					<Filter className="h-4 w-4" aria-hidden="true" />
					<span>{CATEGORY_FILTER_MESSAGES.triggerLabel}</span>
					{activeCount > 0 && (
						<Badge variant="secondary" className="px-1.5 py-0 text-xs">
							{activeCount}
						</Badge>
					)}
				</Button>
			</PopoverTrigger>
			<PopoverContent align="end" className="w-72 space-y-4">
				<div className="space-y-1.5">
					<Label>{CATEGORY_FILTER_MESSAGES.statusLabel}</Label>
					<Select value={statusValue} onValueChange={setStatusValue}>
						<SelectTrigger aria-label={CATEGORY_FILTER_MESSAGES.statusLabel}>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">{CATEGORY_FILTER_MESSAGES.statusAll}</SelectItem>
							<SelectItem value="true">
								{CATEGORY_FILTER_MESSAGES.statusActive}
							</SelectItem>
							<SelectItem value="false">
								{CATEGORY_FILTER_MESSAGES.statusInactive}
							</SelectItem>
						</SelectContent>
					</Select>
				</div>

				<div className="space-y-1.5">
					<Label>{CATEGORY_FILTER_MESSAGES.featuredLabel}</Label>
					<Select value={featuredValue} onValueChange={setFeaturedValue}>
						<SelectTrigger aria-label={CATEGORY_FILTER_MESSAGES.featuredLabel}>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">
								{CATEGORY_FILTER_MESSAGES.featuredAll}
							</SelectItem>
							<SelectItem value="true">
								{CATEGORY_FILTER_MESSAGES.featuredOnly}
							</SelectItem>
							<SelectItem value="false">
								{CATEGORY_FILTER_MESSAGES.featuredStandard}
							</SelectItem>
						</SelectContent>
					</Select>
				</div>

				<div className="space-y-1.5">
					<Label>{CATEGORY_FILTER_MESSAGES.parentLabel}</Label>
					<Select value={parentValue} onValueChange={setParentValue}>
						<SelectTrigger aria-label={CATEGORY_FILTER_MESSAGES.parentLabel}>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">{CATEGORY_FILTER_MESSAGES.parentAll}</SelectItem>
							{rootCategories.map((cat) => (
								<SelectItem key={cat.id} value={String(cat.id)}>
									{cat.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				<div className="flex items-center justify-end gap-2 pt-2">
					<Button type="button" variant="ghost" size="sm" onClick={handleReset}>
						{CATEGORY_FILTER_MESSAGES.resetButton}
					</Button>
					<Button
						type="button"
						size="sm"
						onClick={handleApply}
						className="bg-brand text-brand-foreground hover:bg-brand-hover"
					>
						{CATEGORY_FILTER_MESSAGES.applyButton}
					</Button>
				</div>
			</PopoverContent>
		</Popover>
	);
}
