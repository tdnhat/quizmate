import { ArrowDown, ArrowUp } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import type { ColumnConfig } from '@/shared/ui/data-table';
import type { SubjectResponse } from '@/features/curriculum';
import { SubjectRowActionsView } from '../views/subject-row-actions.view';
import { SUBJECT_LIST_MESSAGES } from './messages.const';

export interface SubjectTableHandlers {
	busyIds: Set<number>;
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
			width: '104px',
			cell: (subject) => (
				<div className="flex items-center gap-1">
					<span className="w-6 font-mono text-xs text-text-secondary">
						{subject.displayOrder}
					</span>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="h-7 w-7"
						disabled={subject.displayOrder === 0 || handlers.busyIds.has(subject.id)}
						onClick={() => handlers.onMoveOrder(subject, -1)}
						aria-label={SUBJECT_LIST_MESSAGES.decreaseOrderLabel(subject.name)}
					>
						<ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="h-7 w-7"
						disabled={handlers.busyIds.has(subject.id)}
						onClick={() => handlers.onMoveOrder(subject, 1)}
						aria-label={SUBJECT_LIST_MESSAGES.increaseOrderLabel(subject.name)}
					>
						<ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
					</Button>
				</div>
			),
		},
		{
			key: 'name',
			header: SUBJECT_LIST_MESSAGES.columns.subject,
			cell: (subject) => (
				<div className="flex flex-col">
					<div className="flex items-center gap-2">
						<span className="font-medium text-text-primary">{subject.name}</span>
						<Badge variant="outline" className="text-[11px] capitalize">
							{subject.colorPreset}
						</Badge>
					</div>
					<span className="text-xs text-text-muted">/{subject.slug}</span>
				</div>
			),
		},
		{
			key: 'gradeName',
			header: SUBJECT_LIST_MESSAGES.columns.grade,
			cell: (subject) => (
				<span className="text-sm text-text-secondary">
					{subject.gradeName}
				</span>
			),
		},
		{
			key: 'topicCount',
			header: SUBJECT_LIST_MESSAGES.columns.topics,
			align: 'center',
			cell: (subject) => (
				<span className="text-sm font-medium text-text-primary">{subject.topicCount}</span>
			),
		},
		{
			key: 'status',
			header: SUBJECT_LIST_MESSAGES.columns.status,
			align: 'center',
			cell: (subject) => (
				<div className="flex items-center justify-center gap-1.5">
					<Badge
						variant={subject.isActive ? 'default' : 'secondary'}
						className={
							subject.isActive
								? 'bg-success-subtle text-success-foreground hover:bg-success-subtle'
								: 'bg-surface-muted text-text-secondary'
						}
					>
						{subject.isActive
							? SUBJECT_LIST_MESSAGES.statusActive
							: SUBJECT_LIST_MESSAGES.statusInactive}
					</Badge>
					{subject.isFeatured && (
						<Badge className="bg-warning-subtle text-warning-foreground hover:bg-warning-subtle">
							{SUBJECT_LIST_MESSAGES.statusFeatured}
						</Badge>
					)}
				</div>
			),
		},
		{
			key: 'actions',
			header: SUBJECT_LIST_MESSAGES.columns.actions,
			align: 'end',
			width: '72px',
			cell: (subject) => (
				<SubjectRowActionsView
					subject={subject}
					disabled={handlers.busyIds.has(subject.id)}
					onEdit={handlers.onEdit}
					onTopics={handlers.onTopics}
					onToggleFeatured={handlers.onToggleFeatured}
					onToggleActive={handlers.onToggleActive}
					onDelete={handlers.onDelete}
				/>
			),
		},
	];
}
