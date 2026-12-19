import { ClassroomTabs } from '@/features/classrooms';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams, useNavigate } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { formatDateTime } from '@/lib/format';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { Trash2 } from '@/shared/icons';
import { RowActions } from '@/shared/ui/row-actions';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { PageHeader } from '@/shared/ui/page-header';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import { AssignmentStatus } from '../views/assignment-status.view';
import { canStart } from '../configurations/assignment.schema';
import { useAssignment, useSubmissions, useAssignmentAction } from '../hooks/assignments.queries';
import { DetailDrawer } from '@/shared/ui/detail-drawer';
import { ListToolbar } from '@/shared/ui/list-toolbar';
import { EmptyState } from '@/shared/ui/empty-state';
import { useListParams } from '@/shared/hooks/use-list-params';
import { SubmissionSummary, SubmissionsView } from '../views/scores.view';
import { AssignmentForm } from './assignment-form.container';

export default function AssignmentDetailContainer() {
	const id = parseEntityId(useParams().assignmentId) ?? 0;
	return <Detail key={id} id={id} />;
}
function Detail({ id }: { id: number }) {
	const navigate = useNavigate();
	const q = useAssignment(id);
	const { studentId } = useParams();
	const location = useLocation();
	const { params, change, clear } = useListParams();
	const search = params.get('search') ?? '';
	const status = params.get('status') ?? '';
	const activeStatus = Object.keys(M.statuses).includes(status) ? status : '';
	const a = q.isFetchedAfterMount ? q.data : undefined;
	const submissions = useSubmissions(id, !!a?.canManage && !q.isError);
	const rows = submissions.isFetchedAfterMount && !submissions.isError && a?.canManage
		? submissions.data
		: undefined;
	const term = search.trim().toLowerCase();
	const filtered = (rows ?? []).filter((row) =>
		(!activeStatus || row.submissionStatus === activeStatus) &&
		(!term || row.displayName.toLowerCase().includes(term) || row.userName.toLowerCase().includes(term)),
	);
	const origin: unknown = location.state?.submissionOrigin;
	const drawer = !!studentId && typeof origin === 'number';
	const selectedId = parseEntityId(studentId);
	const index = filtered.findIndex((row) => row.studentId === selectedId);
	const selected = drawer ? filtered[index] : rows?.find((row) => row.studentId === selectedId);
	const detailUrl = (student: number) => R.submission(id, student) + location.search;
	const lastOrigin = useRef<number | null>(null);
	useLayoutEffect(() => {
		if (drawer) {
			lastOrigin.current = origin;
			return;
		}
		if (studentId || !rows || !lastOrigin.current) return;
		const link = document.getElementById('submission-' + lastOrigin.current);
		const frame = requestAnimationFrame(() => {
			link?.focus();
			lastOrigin.current = null;
		});
		return () => cancelAnimationFrame(frame);
	}, [drawer, origin, studentId, rows]);
	const move = (offset: number) => {
		const target = filtered[index + offset];
		if (target) navigate(detailUrl(target.studentId), { replace: true, state: location.state });
	};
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
	const submissionError = submissions.isError ? (
		<LoadError
			mode="inline"
			message={getApiErrorMessage(submissions.error)}
			onRetry={() => void submissions.refetch()}
		/>
	) : null;
	if (studentId && (!drawer || !selected)) {
		const unavailable = !a.canManage || !selectedId || (!!rows && !selected);
		return (
			<div className="page-reading space-y-6">
				<Link className="text-brand underline" to={R.assignment(id) + location.search}>
					{a.title}
				</Link>
				{unavailable ? (
					<EmptyState variant="not-found" title={M.unavailableSubmission} />
				) : submissionError ?? (selected ? (
					<>
						<PageHeader title={selected.displayName || selected.userName} subtitle={a.title} />
						<SubmissionSummary row={selected} />
					</>
				) : (
					<Skeleton className="h-40" />
				))}
			</div>
		);
	}
	const back = R.classAssignments(a.classroomId);
	const toggle = a.status === 'Closed' ? 'reopen' : 'close';
	return (
		<div className="page-reading space-y-6">
			<PageHeader
				title={a.title}
				subtitle={a.quizTitle}
				eyebrow={M.modes[a.mode]}
				titleAddon={<AssignmentStatus assignment={a} />}
				breadcrumbs={[
					{ label: UI_MESSAGES.breadcrumb.classrooms, to: R.classrooms },
					{ label: a.classroomName, to: R.classroom(a.classroomId) },
					{ label: M.title, to: back },
					{ label: a.title },
				]}
				actions={
					a.canManage && (
						<div className="flex flex-wrap gap-2">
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
										key: 'delete',
										label: M.remove,
										icon: Trash2,
										tone: 'danger',
										onSelect: () => setDialog('remove'),
									},
								]}
							/>
						</div>
					)
				}
			/>
			<ClassroomTabs id={a.classroomId} manager={a.canManage} assignment />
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
						{a.targetType === 'Group' && a.targetGroupName
							? ` (${a.targetGroupName})`
							: ''}
					</h2>
					{submissionError ?? (rows ? (
						<>
							<ListToolbar
								searchLabel={M.studentSearch}
								search={search}
								fields={[{
									key: 'status',
									label: M.state,
									value: activeStatus,
									options: { '': M.allStatuses, ...M.statuses },
								}]}
								onChange={change}
								onClear={() => clear(['search', 'status'])}
							/>
							{!filtered.length && (term || activeStatus) ? (
								<EmptyState
									variant="no-results"
									title={M.noStudents}
									onClearFilters={() => clear(['search', 'status'])}
								/>
							) : (
								<SubmissionsView
									rows={filtered}
									detailUrl={detailUrl}
									emptyMessage={
										a.targetType === 'WholeClass'
											? M.emptyClassSubmissions
											: a.targetType === 'Group'
												? M.emptyGroupSubmissions
												: M.emptySubmissions
									}
								/>
							)}
							{drawer && selected && (
								<DetailDrawer
									title={selected.displayName || selected.userName}
									fullPage={detailUrl(selected.studentId)}
									onClose={() => navigate(-1)}
									onPrevious={index > 0 ? () => move(-1) : undefined}
									onNext={index + 1 < filtered.length ? () => move(1) : undefined}
								>
									<SubmissionSummary row={selected} />
								</DetailDrawer>
							)}
						</>
					) : (
						<Skeleton className="h-40" />
					))}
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
