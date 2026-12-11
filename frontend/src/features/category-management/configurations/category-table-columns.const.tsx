import { ArrowDown, ArrowUp } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import type { ColumnConfig } from '@/shared/ui/data-table';
import type { CategoryResponse } from '../models/response/category.response';
import { CategoryRowActionsView } from '../views/category-row-actions.view';
import { CATEGORY_LIST_MESSAGES } from './messages.const';

export interface CategoryTableHandlers {
	busyIds: Set<number>;
	onMoveOrder: (category: CategoryResponse, delta: -1 | 1) => void;
	onEdit: (category: CategoryResponse) => void;
	onToggleFeatured: (category: CategoryResponse) => void;
	onToggleActive: (category: CategoryResponse) => void;
	onDelete: (category: CategoryResponse) => void;
}

export function createCategoryTableColumns(
	handlers: CategoryTableHandlers,
): ColumnConfig<CategoryResponse>[] {
	return [
		{
			key: 'displayOrder',
			header: CATEGORY_LIST_MESSAGES.columns.order,
			width: '104px',
			cell: (category) => (
				<div className="flex items-center gap-1">
					<span className="w-6 font-mono text-xs text-text-secondary">
						{category.displayOrder}
					</span>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="h-7 w-7"
						disabled={category.displayOrder === 0 || handlers.busyIds.has(category.id)}
						onClick={() => handlers.onMoveOrder(category, -1)}
						aria-label={CATEGORY_LIST_MESSAGES.decreaseOrderLabel(category.name)}
					>
						<ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="h-7 w-7"
						disabled={handlers.busyIds.has(category.id)}
						onClick={() => handlers.onMoveOrder(category, 1)}
						aria-label={CATEGORY_LIST_MESSAGES.increaseOrderLabel(category.name)}
					>
						<ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
					</Button>
				</div>
			),
		},
		{
			key: 'name',
			header: CATEGORY_LIST_MESSAGES.columns.category,
			cell: (category) => (
				<div className="flex flex-col">
					<div className="flex items-center gap-2">
						{category.parentCategoryId && (
							<span className="text-xs text-text-muted" aria-hidden="true">
								↳
							</span>
						)}
						<span className="font-medium text-text-primary">{category.name}</span>
						<Badge variant="outline" className="text-[11px] capitalize">
							{category.colorPreset}
						</Badge>
					</div>
					<span className="text-xs text-text-muted">/{category.slug}</span>
				</div>
			),
		},
		{
			key: 'parentCategoryName',
			header: CATEGORY_LIST_MESSAGES.columns.parent,
			cell: (category) => (
				<span className="text-sm text-text-secondary">
					{category.parentCategoryName ?? CATEGORY_LIST_MESSAGES.noParentFallback}
				</span>
			),
		},
		{
			key: 'quizzes',
			header: CATEGORY_LIST_MESSAGES.columns.quizzes,
			align: 'center',
			cell: (category) => (
				<span className="text-sm">
					<span className="font-medium text-text-primary">{category.quizCount}</span>
					<span className="text-text-muted"> / {category.totalQuizCount}</span>
				</span>
			),
		},
		{
			key: 'status',
			header: CATEGORY_LIST_MESSAGES.columns.status,
			align: 'center',
			cell: (category) => (
				<div className="flex items-center justify-center gap-1.5">
					<Badge
						variant={category.isActive ? 'default' : 'secondary'}
						className={
							category.isActive
								? 'bg-success-subtle text-success-foreground hover:bg-success-subtle'
								: 'bg-surface-muted text-text-secondary'
						}
					>
						{category.isActive
							? CATEGORY_LIST_MESSAGES.statusActive
							: CATEGORY_LIST_MESSAGES.statusInactive}
					</Badge>
					{category.isFeatured && (
						<Badge className="bg-warning-subtle text-warning-foreground hover:bg-warning-subtle">
							{CATEGORY_LIST_MESSAGES.statusFeatured}
						</Badge>
					)}
				</div>
			),
		},
		{
			key: 'actions',
			header: CATEGORY_LIST_MESSAGES.columns.actions,
			align: 'end',
			width: '72px',
			cell: (category) => (
				<CategoryRowActionsView
					category={category}
					disabled={handlers.busyIds.has(category.id)}
					onEdit={handlers.onEdit}
					onToggleFeatured={handlers.onToggleFeatured}
					onToggleActive={handlers.onToggleActive}
					onDelete={handlers.onDelete}
				/>
			),
		},
	];
}
