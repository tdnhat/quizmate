import type { SubjectResponse } from '@/features/curriculum';
import { Eye, EyeOff, Pencil, Star, Tags, Trash2 } from '@/shared/icons';
import { RowActions, type RowActionItem } from '@/shared/ui/row-actions';
import { SUBJECT_LIST_MESSAGES } from '../configurations/messages.const';

export interface SubjectRowActionsViewProps {
	subject: SubjectResponse;
	disabled?: boolean;
	onEdit: (subject: SubjectResponse) => void;
	onTopics: (subject: SubjectResponse) => void;
	onToggleFeatured: (subject: SubjectResponse) => void;
	onToggleActive: (subject: SubjectResponse) => void;
	onDelete: (subject: SubjectResponse) => void;
}

export function SubjectRowActionsView({
	subject,
	disabled = false,
	onEdit,
	onTopics,
	onToggleFeatured,
	onToggleActive,
	onDelete,
}: SubjectRowActionsViewProps) {
	const items: RowActionItem[] = [
		{
			key: 'edit',
			label: SUBJECT_LIST_MESSAGES.actions.edit,
			icon: Pencil,
			onSelect: () => onEdit(subject),
		},
		{
			key: 'topics',
			label: SUBJECT_LIST_MESSAGES.actions.topics,
			icon: Tags,
			onSelect: () => onTopics(subject),
		},
		{
			key: 'featured',
			label: subject.isFeatured
				? SUBJECT_LIST_MESSAGES.actions.removeFeatured
				: SUBJECT_LIST_MESSAGES.actions.markFeatured,
			icon: Star,
			onSelect: () => onToggleFeatured(subject),
		},
		{
			key: 'active',
			label: subject.isActive
				? SUBJECT_LIST_MESSAGES.actions.deactivate
				: SUBJECT_LIST_MESSAGES.actions.activate,
			icon: subject.isActive ? EyeOff : Eye,
			onSelect: () => onToggleActive(subject),
		},
		{
			key: 'delete',
			label: SUBJECT_LIST_MESSAGES.actions.delete,
			icon: Trash2,
			tone: 'danger',
			onSelect: () => onDelete(subject),
		},
	];

	return (
		<RowActions
			items={items}
			ariaLabel={SUBJECT_LIST_MESSAGES.rowActionsAriaLabel(subject.name)}
			disabled={disabled}
		/>
	);
}
