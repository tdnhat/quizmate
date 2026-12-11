import { useMemo, useState } from 'react';
import type { SubjectResponse, TopicResponse } from '@/features/curriculum';
import { Plus } from '@/shared/icons';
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
import { TOPIC_MESSAGES } from '../configurations/messages.const';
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
	subject: SubjectResponse;
	onOpenChange: (open: boolean) => void;
}

export function TopicsDialogContainer({ subject, onOpenChange }: TopicsDialogContainerProps) {
	const topicsQuery = useManagedTopics(subject.id);
	const deactivateMutation = useDeactivateTopic();
	const deleteMutation = useDeleteTopic();
	const [dialog, setDialog] = useState<TopicDialog>(null);
	const [busyIds, setBusyIds] = useState<number[]>([]);
	const busySet = useMemo(() => new Set(busyIds), [busyIds]);
	const topics = topicsQuery.data ?? [];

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
						<DialogDescription>{TOPIC_MESSAGES.dialogDescription}</DialogDescription>
					</DialogHeader>

					<div className="max-h-[60vh] overflow-y-auto">
						<TopicListView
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
							{TOPIC_MESSAGES.addButton}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{dialog && (dialog.kind === 'create' || dialog.kind === 'edit') && (
				<TopicFormContainer
					subjectId={subject.id}
					editingTopic={dialog.kind === 'edit' ? dialog.topic : null}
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
						if (!open) setDialog(null);
					}}
					title={TOPIC_MESSAGES.deleteTitle}
					message={TOPIC_MESSAGES.deleteMessage(dialog.topic.name)}
					confirmText={TOPIC_MESSAGES.deleteConfirm}
					tone="danger"
					onConfirm={async () => {
						try {
							await deleteMutation.mutateAsync({ topic: dialog.topic });
						} catch (error) {
							notify.error(error);
							throw error;
						}
					}}
				/>
			)}
		</>
	);
}
