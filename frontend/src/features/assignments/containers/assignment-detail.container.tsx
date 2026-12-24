import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams, useNavigate } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { localize } from '@/lib/language';
import { parseEntityId } from '@/lib/entity-id';
import { formatDateTime } from '@/lib/format';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { Trash2 } from '@/shared/icons';
import { RowActions } from '@/shared/ui/row-actions';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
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
	const tablet = useMediaQuery('(min-width: 40rem) and (max-width: 63.999rem)');
	const compact = useMediaQuery('(max-width: 39.999rem)');
	const search = params.get('search') ?? '';
	const status = params.get('status') ?? '';
	const activeStatus =
		Object.keys(M.statuses).includes(status) || status === 'Passed' || status === 'Failed'
			? status
			: '';
	const a = q.isFetchedAfterMount ? q.data : undefined;
	const submissions = useSubmissions(id, !!a?.canManage && !q.isError);
	const rows =
		submissions.isFetchedAfterMount && !submissions.isError && a?.canManage
			? submissions.data
			: undefined;
	const term = search.trim().toLowerCase();
	const filtered = (rows ?? []).filter(
		(row) =>
			(!activeStatus ||
				(activeStatus === 'Passed'
					? row.isPassed === true
					: activeStatus === 'Failed'
						? row.isPassed === false
						: row.submissionStatus === activeStatus)) &&
			(!term ||
				row.displayName.toLowerCase().includes(term) ||
				row.userName.toLowerCase().includes(term)),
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
			<div className="mx-auto max-w-[960px] space-y-4">
				<header className="flex items-center justify-between gap-3 border-b bg-surface px-4 py-3">
					<Link
						className="shrink-0 text-sm font-semibold lg:rounded-control lg:border lg:border-border-control lg:px-3.5 lg:py-2"
						to={R.assignment(id) + location.search}
					>
						←{' '}
						<span className={selected ? 'max-lg:sr-only' : ''}>
							{localize('Submissions', 'Danh sách bài nộp')}
						</span>
					</Link>
					{selected && (
						<>
							<div className="min-w-0 flex-1">
								<h1 className="font-semibold wrap-anywhere">
									{compact
										? localize('Submission (read only)', 'Bài nộp (Chỉ đọc)')
										: tablet
											? localize(
													'Submission details (read only)',
													'Chi tiết bài nộp (Chỉ đọc)',
												)
											: localize(
													'Submission details — ',
													'Chi tiết bài nộp — ',
												) + (selected.displayName || selected.userName)}
								</h1>
								<p className="hidden lg:block type-caption text-text-secondary">
									{localize(
										'Read only · Automatic grading',
										'Chế độ chỉ đọc · Hệ thống tự động chấm',
									)}
								</p>
							</div>
							<span className="inline-flex shrink-0 rounded-full bg-brand-subtle px-3 py-1 type-caption text-brand-strong">
								{tablet
									? localize('Automatically graded', 'Tự động chấm')
									: localize('Read only', 'Chỉ đọc')}
							</span>
						</>
					)}
				</header>
				{unavailable ? (
					<EmptyState variant="not-found" title={M.unavailableSubmission} />
				) : (
					(submissionError ??
					(selected ? (
						<SubmissionSummary row={selected} assignmentId={id} />
					) : (
						<Skeleton className="h-40" />
					)))
				)}
			</div>
		);
	}
	const assigned = (rows ?? []).filter((r) => r.submissionStatus !== 'NotAssigned');
	const submitted = assigned.filter((r) => r.attemptCount > 0);
	const bestScores = submitted.flatMap((r) => (r.bestScore == null ? [] : [r.bestScore]));
	const passedCount = submitted.filter((r) => r.isPassed === true).length;
	const failedCount = submitted.filter((r) => r.isPassed === false).length;
	const back = R.classAssignments(a.classroomId);
	const toggle = a.status === 'Closed' ? 'reopen' : 'close';
	return (
		<div
			className={
				a.canManage
					? 'space-y-5'
					: 'mx-auto max-w-[960px] space-y-6 rounded-container border bg-surface p-5 sm:p-7'
			}
		>
			<section className="space-y-4">
				{a.canManage && (
					<header className="flex items-center gap-3 lg:hidden">
						<Link to={back} aria-label={M.title}>
							←
						</Link>
						<h1 className="flex-1 text-base font-semibold">
							<span className="sm:hidden">
								{localize('Submissions', 'Bài nộp')} {a.title}
							</span>
							<span className="hidden sm:inline">
								{localize('Submissions — ', 'Bài nộp — ')}
								{a.title}
							</span>
						</h1>
						{rows && (
							<strong className="shrink-0 font-mono text-xs text-success-foreground sm:text-sm">
								{submitted.length}/{assigned.length}
								<span className="hidden sm:inline">
									{' '}
									{localize('auto-graded', 'đã tự động chấm')}
								</span>
							</strong>
						)}
					</header>
				)}
				<details open={!(compact || tablet) || !a.canManage} className="group">
					<summary
						className={
							a.canManage
								? 'lg:hidden cursor-pointer text-sm font-semibold text-brand-strong'
								: 'hidden'
						}
					>
						{M.title}
					</summary>
					<div className="flex flex-wrap items-center gap-2">
						<Link
							to={a.canManage ? back : R.assignments}
							className={
								(a.canManage ? 'max-lg:hidden ' : '') +
								'rounded-control border bg-surface px-3 py-2 type-small font-semibold'
							}
						>
							← {a.canManage ? localize('Class assignments', 'Bài tập lớp') : M.mine}
						</Link>
						<AssignmentStatus assignment={a} />
						<span className="type-small text-brand-strong">
							{a.classroomName} · {M.modes[a.mode]}
						</span>
						<div className="ml-auto">
							{a.canManage && (
								<div className="flex flex-wrap gap-2">
									<Button size="sm" onClick={() => setDialog('edit')}>
										{M.edit}
									</Button>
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
							)}
						</div>
					</div>
				</details>
				<h1
					className={
						a.canManage
							? 'hidden lg:block type-h2 wrap-anywhere'
							: 'type-h1 wrap-anywhere'
					}
				>
					{a.canManage && localize('Submission list — ', 'Danh sách bài nộp — ')}
					{a.title}
				</h1>
				{!a.canManage && (
					<>
						{a.quizTitle !== a.title && (
							<p className="type-small text-text-secondary wrap-anywhere">
								{a.quizTitle}
							</p>
						)}
						{a.instructions && (
							<p className="whitespace-pre-wrap break-words">{a.instructions}</p>
						)}
					</>
				)}
			</section>
			{a.canManage ? (
				<details className="max-lg:hidden">
					<summary className="cursor-pointer type-small font-semibold text-brand-strong">
						{M.startAt} · {M.dueAt} · {M.attempts}
					</summary>
					{a.quizTitle !== a.title && (
						<p className="type-small text-text-secondary wrap-anywhere">
							{a.quizTitle}
						</p>
					)}
					{a.instructions && (
						<p className="whitespace-pre-wrap break-words">{a.instructions}</p>
					)}
					<p className="py-2 type-small">
						{a.startAt ? formatDateTime(a.startAt) : M.now} –{' '}
						{a.dueAt ? formatDateTime(a.dueAt) : M.noDue} · {M.attempts}{' '}
						{a.maxAttempts ?? M.unlimited}
					</p>
				</details>
			) : (
				<div className="space-y-2">
					<dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
						{[
							[M.mode, M.modes[a.mode]],
							[M.dueAt, a.dueAt ? formatDateTime(a.dueAt) : M.noDue],
							[M.attempts, M.tries(a.myAttemptCount, a.maxAttempts)],
							[
								localize('Answer release', 'Công bố đáp án'),
								a.mode === 'Practice'
									? localize('Shown immediately', 'Hiển thị ngay')
									: a.showCorrectAnswersAfterDue
										? localize('After due / close', 'Sau hạn / khi đóng')
										: localize('Hidden', 'Ẩn đáp án'),
							],
						].map(([label, value]) => (
							<div
								className="space-y-1 rounded-control bg-surface-subtle p-3"
								key={label}
							>
								<dt className="text-sm text-text-secondary">{label}</dt>
								<dd className="type-small font-bold tabular-nums">{value}</dd>
							</div>
						))}
					</dl>
					{a.startAt && (
						<p className="type-small text-text-secondary">
							{M.startAt}: {formatDateTime(a.startAt)}
						</p>
					)}
				</div>
			)}
			{a.canManage ? (
				<section className="space-y-3">
					<h2 className="sr-only">
						{M.submissions} · {M.targets[a.targetType]}
						{a.targetType === 'Group' && a.targetGroupName
							? ` (${a.targetGroupName})`
							: ''}
					</h2>
					{submissionError ??
						(rows ? (
							<>
								<dl className="hidden lg:grid lg:grid-cols-4 gap-4">
									{[
										{
											label: localize('Total submissions', 'Tổng bài nộp'),
											value: `${submitted.length}/${assigned.length}`,
											tone: 'text-brand-strong',
										},
										{
											label: localize(
												'Automatically graded',
												'Đã tự động chấm',
											),
											value: String(submitted.length),
											tone: 'text-success-foreground',
										},
										{
											label: localize('Average score', 'Điểm trung bình'),
											value: bestScores.length
												? (
														bestScores.reduce((x, y) => x + y, 0) /
														bestScores.length
													).toFixed(1)
												: '—',
											tone: 'text-text-default',
										},
										{
											label: localize('Not submitted', 'Chưa nộp'),
											value: String(
												assigned.filter(
													(r) => r.submissionStatus === 'NotStarted',
												).length,
											),
											tone: 'text-warning-foreground',
										},
									].map(({ label, value, tone }) => (
										<div
											key={label}
											className="rounded-container border bg-surface p-5"
										>
											<dt className="type-small text-text-secondary">
												{label}
											</dt>
											<dd
												className={`type-h1 font-mono tabular-nums ${tone}`}
											>
												{value}
											</dd>
										</div>
									))}
								</dl>
								<div className="flex flex-wrap gap-2 max-lg:hidden">
									{[
										{
											value: '',
											label: `${localize('All', 'Tất cả')} (${rows.length})`,
										},
										{
											value: 'Passed',
											label: `${localize('Passed', 'Đạt')} (${passedCount})`,
										},
										{
											value: 'Failed',
											label: `${localize('Failed', 'Chưa đạt')} (${failedCount})`,
										},
										{
											value: 'NotStarted',
											label: `${M.statuses.NotStarted} (${assigned.filter((r) => r.submissionStatus === 'NotStarted').length})`,
										},
										...(rows.some((r) => r.submissionStatus === 'NotAssigned')
											? [
													{
														value: 'NotAssigned',
														label: M.statuses.NotAssigned,
													},
												]
											: []),
									].map((item) => (
										<Button
											size="sm"
											className="rounded-full"
											key={item.value}
											variant={
												activeStatus === item.value ? 'default' : 'outline'
											}
											aria-pressed={activeStatus === item.value}
											onClick={() => change('status', item.value)}
										>
											{item.label}
										</Button>
									))}
								</div>
								<details
									className={term || activeStatus ? '' : 'max-lg:hidden'}
									open={!!term || !!activeStatus}
								>
									<summary className="cursor-pointer type-small text-brand-strong">
										{M.studentSearch}
									</summary>
									<ListToolbar
										searchLabel={M.studentSearch}
										search={search}
										fields={[]}
										onChange={change}
										onClear={() => clear(['search', 'status'])}
									/>
								</details>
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
										onNext={
											index + 1 < filtered.length ? () => move(1) : undefined
										}
									>
										<section className="rounded-container border border-border-default bg-surface p-6">
											<div className="mb-4 flex justify-end">
												<span className="inline-flex rounded-full bg-brand-subtle px-3 py-1 type-caption font-semibold text-brand-strong">
													{localize('Read only', 'Chỉ đọc')}
												</span>
											</div>
											<SubmissionSummary row={selected} assignmentId={id} />
										</section>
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
				<div className="flex flex-wrap items-center justify-end gap-4 max-sm:[&_button]:w-full max-sm:sticky max-sm:bottom-24">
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
