import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { formatDateTime } from '@/lib/format';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { Trash2, RefreshCw } from '@/shared/icons';
import { RowActions } from '@/shared/ui/row-actions';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { PageHeader } from '@/shared/ui/page-header';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import { availability, canStart } from '../configurations/assignment.schema';
import { useAssignment, useSubmissions, useAssignmentAction } from '../hooks/assignments.queries';
import { SubmissionsView } from '../views/scores.view';
import { AssignmentForm } from './assignment-form.container';

export default function AssignmentDetailContainer() {
	const id = parseEntityId(useParams().assignmentId) ?? 0;
	return <Detail key={id} id={id} />;
}
function Detail({ id }: { id: number }) {
	const navigate = useNavigate();
	const q = useAssignment(id);
	const a = q.data;
	const submissions = useSubmissions(id, !!a?.canManage && !q.isError);
	const action = useAssignmentAction(id);
	const [dialog, setDialog] = useState<'close' | 'reopen' | 'remove' | 'edit' | null>(null);
	const close = () => {
		setDialog(null);
		action.reset();
	};
	if (!id || q.isError)
		return (
			<LoadError
				mode="page"
				message={q.error ? getApiErrorMessage(q.error) : M.invalid}
				onRetry={id ? () => void q.refetch() : undefined}
			/>
		);
	if (!a) return <Skeleton className="h-40" />;
	const back = R.classAssignments(a.classroomId);
	const toggle = a.status === 'Closed' ? 'reopen' : 'close';
	return (
		<div className="page-reading space-y-6">
			<PageHeader
				title={a.title}
				subtitle={a.quizTitle}
				eyebrow={M.modes[a.mode] + ' · ' + availability(a)}
				breadcrumbs={[
					{ label: UI_MESSAGES.breadcrumb.classrooms, to: R.classrooms },
					{ label: a.classroomName, to: R.classroom(a.classroomId) },
					{ label: M.title, to: back },
					{ label: a.title },
				]}
				actions={
					<div className="flex flex-wrap gap-2">
						{a.canManage ? (
							<>
								<Button onClick={() => setDialog('edit')}>{M.edit}</Button>
								<RowActions
									ariaLabel={UI_MESSAGES.common.actionsFor(a.title)}
									items={[
										{
											key: toggle,
											label: M[toggle],
											onSelect: () => setDialog(toggle),
										},
										{
											key: 'refresh',
											label: M.refresh,
											icon: RefreshCw,
											disabled: q.isFetching,
											disabledReason: M.refreshing,
											onSelect: () => {
												void q.refetch();
												void submissions.refetch();
											},
										},
										{
											key: 'delete',
											label: M.remove,
											icon: Trash2,
											tone: 'danger',
											onSelect: () => setDialog('remove'),
										},
									]}
								/>
							</>
						) : (
							<Button
								variant="outline"
								disabled={q.isFetching}
								onClick={() => void q.refetch()}
							>
								{M.refresh}
							</Button>
						)}
					</div>
				}
			/>
			{a.instructions && <p className="whitespace-pre-wrap break-words">{a.instructions}</p>}
			<dl className="grid gap-4 sm:grid-cols-3">
				{[
					[M.startAt, a.startAt ? formatDateTime(a.startAt) : M.now],
					[M.dueAt, a.dueAt ? formatDateTime(a.dueAt) : M.noDue],
					[
						M.attempts,
						a.canManage
							? String(a.maxAttempts ?? M.unlimited)
							: M.tries(a.myAttemptCount, a.maxAttempts),
					],
				].map(([label, value]) => (
					<div key={label}>
						<dt className="text-sm">{label}</dt>
						<dd className="font-medium">{value}</dd>
					</div>
				))}
			</dl>
			{a.canManage ? (
				<section className="space-y-3">
					<h2 className="text-lg font-semibold">
						{M.submissions} · {M.targets[a.targetType]}
					</h2>
					{submissions.isError ? (
						<LoadError
							mode="inline"
							message={getApiErrorMessage(submissions.error)}
							onRetry={() => void submissions.refetch()}
						/>
					) : submissions.data ? (
						<SubmissionsView rows={submissions.data} />
					) : (
						<Skeleton className="h-40" />
					)}
					{dialog === 'edit' ? (
						<AssignmentForm assignment={a} roomId={a.classroomId} close={close} />
					) : (
						dialog && (
							<ConfirmDialog
								open
								title={M.confirm(M[dialog], a.title)}
								confirmText={M[dialog]}
								tone={dialog === 'reopen' ? 'default' : 'danger'}
								errorMessage={
									action.error ? getApiErrorMessage(action.error) : undefined
								}
								message={
									dialog === 'remove'
										? M.deleteInfo
										: dialog === 'close'
											? M.closeInfo
											: M.reopenInfo
								}
								onOpenChange={(o) => {
									if (!o) close();
								}}
								onConfirm={async () => {
									await action.mutateAsync(dialog);
									if (dialog === 'remove') navigate(back, { replace: true });
								}}
							/>
						)
					)}
				</section>
			) : (
				<div className="flex flex-wrap items-center gap-4">
					{canStart(a) && (
						<Button onClick={() => navigate(R.takeAssignment(id))}>{M.start}</Button>
					)}
					{a.myLatestResultId && (
						<Link
							className="underline"
							to={R.quizResults(a.quizId, a.myLatestResultId)}
						>
							{M.latest}
						</Link>
					)}
				</div>
			)}
		</div>
	);
}
