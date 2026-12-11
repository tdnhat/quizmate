import { Eye, EyeOff, Pencil, Star, Trash2 } from '@/shared/icons';
import { RowActions, type RowActionItem } from '@/shared/ui/row-actions';
import { CATEGORY_LIST_MESSAGES } from '../configurations/messages.const';
import type { CategoryResponse } from '../models/response/category.response';

export interface CategoryRowActionsViewProps {
	category: CategoryResponse;
	disabled?: boolean;
	onEdit: (category: CategoryResponse) => void;
	onToggleFeatured: (category: CategoryResponse) => void;
	onToggleActive: (category: CategoryResponse) => void;
	onDelete: (category: CategoryResponse) => void;
}

export function CategoryRowActionsView({
	category,
	disabled = false,
	onEdit,
	onToggleFeatured,
	onToggleActive,
	onDelete,
}: CategoryRowActionsViewProps) {
	const items: RowActionItem[] = [
		{
			key: 'edit',
			label: CATEGORY_LIST_MESSAGES.actions.edit,
			icon: Pencil,
			onSelect: () => onEdit(category),
		},
		{
			key: 'featured',
			label: category.isFeatured
				? CATEGORY_LIST_MESSAGES.actions.removeFeatured
				: CATEGORY_LIST_MESSAGES.actions.markFeatured,
			icon: Star,
			onSelect: () => onToggleFeatured(category),
		},
		{
			key: 'active',
			label: category.isActive
				? CATEGORY_LIST_MESSAGES.actions.deactivate
				: CATEGORY_LIST_MESSAGES.actions.activate,
			icon: category.isActive ? EyeOff : Eye,
			onSelect: () => onToggleActive(category),
		},
		{
			key: 'delete',
			label: CATEGORY_LIST_MESSAGES.actions.delete,
			icon: Trash2,
			tone: 'danger',
			onSelect: () => onDelete(category),
		},
	];

	return (
		<RowActions
			items={items}
			ariaLabel={CATEGORY_LIST_MESSAGES.rowActionsAriaLabel(category.name)}
			disabled={disabled}
		/>
	);
}
