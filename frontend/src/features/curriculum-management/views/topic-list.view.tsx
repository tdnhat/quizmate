import type { TopicResponse } from '@/features/curriculum';
import { EyeOff, Pencil, Trash2 } from '@/shared/icons';
import { Badge } from '@/shared/ui/badge';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { RowActions } from '@/shared/ui/row-actions';
import { Skeleton } from '@/shared/ui/skeleton';
import { LEVEL_MESSAGES as M, TOPIC_MESSAGES } from '../configurations/messages.const';

export interface TopicListViewProps {
	ownerId?: number;
	topics: TopicResponse[];
	isLoading: boolean;
	isError: boolean;
	busyIds: Set<number>;
	onRetry: () => void;
	onAdd: () => void;
	onEdit: (topic: TopicResponse) => void;
	onDeactivate: (topic: TopicResponse) => void;
	onDelete: (topic: TopicResponse) => void;
}

export function TopicListView({
	ownerId,
	topics,
	isLoading,
	isError,
	busyIds,
	onRetry,
	onAdd,
	onEdit,
	onDeactivate,
	onDelete,
}: TopicListViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={TOPIC_MESSAGES.loadErrorTitle}
				message={TOPIC_MESSAGES.loadErrorMessage}
				onRetry={onRetry}
			/>
		);
	}

	if (isLoading) {
		return (
			<div className="space-y-2">
				{Array.from({ length: 3 }).map((_, idx) => (
					<Skeleton key={idx} className="h-10 w-full" />
				))}
			</div>
		);
	}

	if (topics.length === 0) {
		return (
			<EmptyState
				variant="none-yet"
				title={TOPIC_MESSAGES.emptyTitle}
				description={TOPIC_MESSAGES.emptyDescription}
				action={{ label: ownerId ? M.customAdd : TOPIC_MESSAGES.addButton, onClick: onAdd }}
			/>
		);
	}

	return (
		<ul className="divide-y divide-border-subtle rounded-lg border border-border-default">
			{topics.map((topic) => (
				<li key={topic.id} className="flex items-center justify-between gap-3 px-3 py-2">
					<div className="min-w-0">
						<p className="flex items-center gap-2 text-sm font-medium text-text-primary">
							{topic.parentTopicId && (
								<span className="text-xs text-text-muted" aria-hidden="true">
									↳
								</span>
							)}
							<span className="truncate">{topic.name}</span>
							{ownerId && topic.isOfficial && (
								<Badge variant="outline">{M.official}</Badge>
							)}
							{!topic.isOfficial && (
								<Badge variant="outline" className="text-[11px]">
									{TOPIC_MESSAGES.customBadge}
								</Badge>
							)}
						</p>
						<p className="truncate text-xs text-text-muted">
							{topic.parentTopicName ?? `/${topic.slug}`}
						</p>
					</div>
					{(ownerId === undefined
						? topic.isOfficial
						: !topic.isOfficial && topic.ownerId === ownerId) && (
						<RowActions
							ariaLabel={TOPIC_MESSAGES.rowActionsAriaLabel(topic.name)}
							disabled={busyIds.has(topic.id)}
							items={[
								{
									key: 'edit',
									label: TOPIC_MESSAGES.actions.edit,
									icon: Pencil,
									onSelect: () => onEdit(topic),
								},
								...(ownerId
									? []
									: [
											{
												key: 'deactivate',
												label: TOPIC_MESSAGES.actions.deactivate,
												icon: EyeOff,
												onSelect: () => onDeactivate(topic),
											},
										]),
								{
									key: 'delete',
									label: TOPIC_MESSAGES.actions.delete,
									icon: Trash2,
									tone: 'danger',
									onSelect: () => onDelete(topic),
								},
							]}
						/>
					)}
				</li>
			))}
		</ul>
	);
}
