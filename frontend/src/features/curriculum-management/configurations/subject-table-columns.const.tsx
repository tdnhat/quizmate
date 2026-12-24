import { localize } from '@/lib/language';
import { Button } from '@/shared/ui/button';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { IconButton } from '@/shared/ui/icon-button';
import { ArrowDown, ArrowUp } from '@/shared/icons';

import { ColorSwatch } from '@/shared/ui/color-swatch';
import type { ColumnConfig } from '@/shared/ui/data-table';
import type { SubjectResponse } from '@/features/curriculum';
import { SubjectRowActionsView } from '../views/subject-row-actions.view';
import { SUBJECT_LIST_MESSAGES } from './messages.const';

export interface SubjectTableHandlers {
	busyIds: Set<number>;
	/** Display order is kept per grade, so reordering needs one grade in view. */
	canReorder: boolean;
	reordering: boolean;
	/** Subject already shown first or last across all pages: it cannot move further that way. */
	firstSubjectId?: number;
	lastSubjectId?: number;
	onMoveOrder: (subject: SubjectResponse, delta: -1 | 1) => void;
	onEdit: (subject: SubjectResponse) => void;
	onTopics: (subject: SubjectResponse) => void;
	onToggleFeatured: (subject: SubjectResponse) => void;
	onToggleActive: (subject: SubjectResponse) => void;
	onDelete: (subject: SubjectResponse) => void;
}

export function createSubjectTableColumns(
	handlers: SubjectTableHandlers,
): ColumnConfig<SubjectResponse>[] {
	return [
		{
			key: 'displayOrder',
			header: SUBJECT_LIST_MESSAGES.columns.order,
			width: handlers.canReorder ? '104px' : '64px',
			cardRole: handlers.canReorder ? undefined : 'hidden',
			cell: (subject) =>
				handlers.canReorder ? (
					<div className="flex flex-wrap items-center gap-1">
						<span className="w-6 font-mono text-xs text-text-secondary">
							{subject.displayOrder}
						</span>
						<IconButton
							type="button"
							className="md:size-7"
							disabled={
								subject.id === handlers.firstSubjectId ||
								handlers.reordering ||
								handlers.busyIds.has(subject.id)
							}
							onClick={() => handlers.onMoveOrder(subject, -1)}
							disabledReason={
								handlers.reordering || handlers.busyIds.has(subject.id)
									? UI_MESSAGES.saving
									: UI_MESSAGES.firstItem
							}
							label={SUBJECT_LIST_MESSAGES.decreaseOrderLabel(subject.name)}
						>
							<ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
						</IconButton>
						<IconButton
							type="button"
							className="md:size-7"
							disabled={
								subject.id === handlers.lastSubjectId ||
								handlers.reordering ||
								handlers.busyIds.has(subject.id)
							}
							onClick={() => handlers.onMoveOrder(subject, 1)}
							disabledReason={
								handlers.reordering || handlers.busyIds.has(subject.id)
									? UI_MESSAGES.saving
									: UI_MESSAGES.lastItem
							}
							label={SUBJECT_LIST_MESSAGES.increaseOrderLabel(subject.name)}
						>
							<ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
						</IconButton>
					</div>
				) : (
					<span className="font-mono text-xs text-text-muted">
						{subject.displayOrder}
					</span>
				),
		},
		{
			key: 'name',
			header: SUBJECT_LIST_MESSAGES.columns.subject,
			cardRole: 'title',
			cell: (subject) => (
				<div className="flex min-w-0 flex-col">
					<div className="flex min-w-0 items-center gap-2">
						<ColorSwatch
							preset={subject.colorPreset}
							label={SUBJECT_LIST_MESSAGES.colorLabel(subject.colorPreset)}
						/>
						<span className="break-words font-medium text-text-primary">
							{subject.name}
							<span className="block text-xs font-normal text-text-secondary lg:hidden">
								{subject.topicCount} {localize('topics', 'chủ đề')}
							</span>
						</span>
					</div>
				</div>
			),
		},
		{
			key: 'topicCount',
			cardRole: 'hidden',
			header: localize('Topic count', 'Số chủ đề'),
			align: 'center',
			cell: (subject) => (
				<span className="font-mono tabular-nums">
					{subject.topicCount}
					<span className="lg:hidden"> {localize('topics', 'chủ đề')}</span>
				</span>
			),
		},
		{
			key: 'isFeatured',
			header: localize('Featured', 'Nổi bật'),
			cell: (subject) => (
				<Button
					variant="outline"
					size="sm"
					className="rounded-full aria-pressed:bg-brand-subtle aria-pressed:text-brand-strong"
					aria-pressed={subject.isFeatured}
					disabled={handlers.busyIds.has(subject.id)}
					onClick={() => handlers.onToggleFeatured(subject)}
				>
					{subject.isFeatured
						? '★ ' + SUBJECT_LIST_MESSAGES.statusFeatured
						: localize('Standard', 'Bình thường')}
				</Button>
			),
		},
		{
			key: 'isActive',
			header: localize('Active', 'Hoạt động'),
			cell: (subject) => (
				<Button
					variant="outline"
					size="sm"
					className="rounded-full aria-pressed:bg-success-subtle aria-pressed:text-success-foreground"
					aria-pressed={subject.isActive}
					disabled={handlers.busyIds.has(subject.id)}
					onClick={() => handlers.onToggleActive(subject)}
				>
					{subject.isActive
						? SUBJECT_LIST_MESSAGES.statusActive
						: localize('Off', 'Đang tắt')}
				</Button>
			),
		},
		{
			key: 'actions',
			header: SUBJECT_LIST_MESSAGES.columns.actions,
			cardRole: 'actions',
			align: 'end',
			width: '144px',
			cell: (subject) => (
				<div className="flex items-center justify-end gap-1">
					<Button
						variant="outline"
						className="hidden lg:inline-flex border-danger/40 text-danger"
						size="sm"
						disabled={handlers.busyIds.has(subject.id)}
						onClick={() => handlers.onDelete(subject)}
					>
						{SUBJECT_LIST_MESSAGES.actions.delete}
					</Button>
					<SubjectRowActionsView
						subject={subject}
						disabled={handlers.busyIds.has(subject.id)}
						onEdit={handlers.onEdit}
						onTopics={handlers.onTopics}
						onToggleFeatured={handlers.onToggleFeatured}
						onToggleActive={handlers.onToggleActive}
						onDelete={handlers.onDelete}
					/>
				</div>
			),
		},
	];
}
