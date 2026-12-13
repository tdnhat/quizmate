import { useMemo, useState } from 'react';
import type { SubjectResponse, TopicResponse } from '@/features/curriculum';
import { Plus } from '@/shared/icons';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/shared/ui/dialog';
import { useManagedTopicDetail } from '../hooks/levels.queries';
import { LEVEL_MESSAGES as M, TOPIC_MESSAGES } from '../configurations/messages.const';
import {
	useDeactivateTopic,
	useDeleteTopic,
	useManagedTopics,
} from '../hooks/curriculum-management.queries';
import { TopicListView } from '../views/topic-list.view';
import { TopicFormContainer } from './topic-form.container';

type TopicDialog =
	| { kind: 'create' }
	| { kind: 'edit'; topic: TopicResponse }
	| { kind: 'delete'; topic: TopicResponse }
	| null;

export interface TopicsDialogContainerProps {
	ownerId?: number;
	subject: SubjectResponse;
	onOpenChange: (open: boolean) => void;
}

export function TopicsDialogContainer({
	subject,
	ownerId,
	onOpenChange,
}: TopicsDialogContainerProps) {
	const topicsQuery = useManagedTopics(subject.id);
	const deactivateMutation = useDeactivateTopic();
	const deleteMutation = useDeleteTopic();
	const [dialog, setDialog] = useState<TopicDialog>(null);
	const [busyIds, setBusyIds] = useState<number[]>([]);
	const busySet = useMemo(() => new Set(busyIds), [busyIds]);
	const topics = topicsQuery.data ?? [];
	const detail = useManagedTopicDetail(dialog?.kind === 'edit' ? dialog.topic.id : 0);
	const personal = ownerId !== undefined;
	const editable =
		detail.data &&
		detail.data.subjectId === subject.id &&
		(personal
			? !detail.data.isOfficial && detail.data.ownerId === ownerId
			: detail.data.isOfficial);

	const deactivate = async (topic: TopicResponse) => {
		setBusyIds((ids) => [...ids, topic.id]);
		try {
			await deactivateMutation.mutateAsync({ topic });
		} catch (error) {
			notify.error(error);
		} finally {
			setBusyIds((ids) => ids.filter((id) => id !== topic.id));
		}
	};

	return (
		<>
			<Dialog open onOpenChange={onOpenChange}>
				<DialogContent className="sm:max-w-2xl">
					<DialogHeader>
						<DialogTitle>{TOPIC_MESSAGES.dialogTitle(subject.name)}</DialogTitle>
						<DialogDescription>
							{personal ? M.personalHelp : TOPIC_MESSAGES.dialogDescription}
						</DialogDescription>
					</DialogHeader>

					<div className="max-h-[60vh] overflow-y-auto">
						<TopicListView
							ownerId={ownerId}
							topics={topics}
							isLoading={topicsQuery.isLoading}
							isError={topicsQuery.isError}
							busyIds={busySet}
							onRetry={() => void topicsQuery.refetch()}
							onAdd={() => setDialog({ kind: 'create' })}
							onEdit={(topic) => setDialog({ kind: 'edit', topic })}
							onDeactivate={(topic) => void deactivate(topic)}
							onDelete={(topic) => setDialog({ kind: 'delete', topic })}
						/>
					</div>

					{dialog?.kind === 'edit' && !editable && (
						<div role="status">
							{detail.isPending ? (
								<span>{M.loading}</span>
							) : (
								<>
									<span>{M.loadError}</span>
									<Button
										type="button"
										variant="outline"
										onClick={() => void detail.refetch()}
									>
										{M.retry}
									</Button>
								</>
							)}
						</div>
					)}
					<DialogFooter className="gap-2">
						<Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
							{TOPIC_MESSAGES.closeButton}
						</Button>
						<Button
							type="button"
							className="bg-brand text-brand-foreground hover:bg-brand-hover"
							onClick={() => setDialog({ kind: 'create' })}
						>
							<Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
							{personal ? M.customAdd : TOPIC_MESSAGES.addButton}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{dialog && (dialog.kind === 'create' || (dialog.kind === 'edit' && editable)) && (
				<TopicFormContainer
					ownerId={ownerId}
					subjectId={subject.id}
					editingTopic={dialog.kind === 'edit' ? (detail.data ?? null) : null}
					topics={topics}
					onOpenChange={(open) => {
						if (!open) setDialog(null);
					}}
				/>
			)}

			{dialog?.kind === 'delete' && (
				<ConfirmDialog
					open
					onOpenChange={(open) => {
						if (!open) {
							deleteMutation.reset();
							setDialog(null);
						}
					}}
					title={TOPIC_MESSAGES.deleteTitle}
					message={TOPIC_MESSAGES.deleteMessage(dialog.topic.name)}
					confirmText={TOPIC_MESSAGES.deleteConfirm}
					tone="danger"
					errorMessage={
						deleteMutation.error ? getApiErrorMessage(deleteMutation.error) : undefined
					}
					onConfirm={() => deleteMutation.mutateAsync({ topic: dialog.topic })}
				/>
			)}
		</>
	);
}
