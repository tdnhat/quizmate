import { localize } from '@/lib/language';
import { useListParams } from '@/shared/hooks/use-list-params';
import { ListToolbar } from '@/shared/ui/list-toolbar';
import { assignmentGroups } from '../utils/assignment-groups.utility';
import { EmptyState } from '@/shared/ui/empty-state';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { ClassroomHeader, useClassroom } from '@/features/classrooms';
import { parseEntityId } from '@/lib/entity-id';
import { formatDateTime } from '@/lib/format';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { isAdmin, hasRole } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { LoadError } from '@/shared/ui/load-error';
import { Pagination } from '@/shared/ui/pagination';
import { Skeleton } from '@/shared/ui/skeleton';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import { AssignmentStatus } from '../views/assignment-status.view';
import { useAssignments, useGradebook } from '../hooks/assignments.queries';
import { GradebookView } from '../views/scores.view';
import { AssignmentForm } from './assignment-form.container';

export default function AssignmentsContainer() {
	const { classroomId } = useParams();
	const id = parseEntityId(classroomId);
	if (classroomId && !id) return <LoadError mode="page" message={M.invalid} />;
	return <List key={id ?? 0} id={id ?? 0} />;
}
function List({ id }: { id: number }) {
	const { user } = useSession();
	const room = useClassroom(id);
	const { params, change, clear, pagination } = useListParams();
	const { page, pageSize } = pagination;
	const search = params.get('search') ?? '';
	const rawStatus = params.get('status');
	const rawMode = params.get('mode');
	const status = rawStatus === 'Published' || rawStatus === 'Closed' ? rawStatus : undefined;
	const mode = rawMode === 'Practice' || rawMode === 'Exam' ? rawMode : undefined;
	const reset = () => clear(['search', 'mode', 'status']);
	const book = params.get('book') === '1';
	const [create, setCreate] = useState(false);
	const manager =
		!!room.data &&
		(isAdmin(user) || (hasRole(user, 'Teacher') && room.data.teacherId === user?.id));
	const show = book && manager;
	const AssignmentHeading = id ? 'h2' : 'h3';
	const list = useAssignments(
		id,
		{ page, pageSize, search: search.trim() || undefined, status, mode },
		!show && (!id || (!!room.data && !room.isError)),
	);
	const grades = useGradebook(id, show && !room.isError);
	const query = show ? grades : list;
	if (id && room.isError)
		return (
			<LoadError
				mode="page"
				message={getApiErrorMessage(room.error)}
				onRetry={() => void room.refetch()}
			/>
		);
	if (id && !room.data) return <Skeleton className="h-40" />;
	return (
		<div className={id ? 'space-y-5' : 'mx-auto max-w-[1080px] space-y-5'}>
			{id && room.data ? (
				<ClassroomHeader
					room={room.data}
					manager={manager}
					section={show ? M.book : M.title}
					actions={
						manager && (
							<div className="flex flex-wrap gap-2">
								<Button
									variant="outline"
									onClick={() => change('book', book ? '' : '1')}
								>
									{show ? M.title : M.book}
								</Button>
								{!room.data?.isArchived && (
									<Button onClick={() => setCreate(true)}>{M.create}</Button>
								)}
							</div>
						)
					}
				/>
			) : (
				<PageHeader
					title={M.mine}
					subtitle={localize(
						'Track upcoming deadlines, open practice, and submitted work across your classes.',
						'Theo dõi hạn nộp sắp tới, bài đang mở và bài đã nộp trong các lớp của bạn.',
					)}
				/>
			)}
			{!show && (
				<div className="flex flex-wrap items-start gap-2">
					{(['', 'Published', 'Closed'] as const).map((v) => (
						<Button
							size="sm"
							key={v}
							variant={(status ?? '') === v ? 'default' : 'outline'}
							className="rounded-full"
							aria-pressed={(status ?? '') === v}
							onClick={() => change('status', v)}
						>
							{v === 'Published'
								? M.published
								: v === 'Closed'
									? M.closed
									: M.allStatuses}
						</Button>
					))}
					<details className="ml-auto open:w-full" open={!!search || !!mode}>
						<summary className="w-fit rounded-control border bg-surface px-3 py-2 type-small cursor-pointer">
							{M.search}
						</summary>
						<ListToolbar
							searchLabel={M.search}
							search={search}
							fields={[
								{
									key: 'mode',
									label: M.mode,
									value: mode ?? '',
									options: { '': M.allModes, ...M.modes },
								},
							]}
							onChange={change}
							onClear={reset}
						/>
					</details>
				</div>
			)}
			{query.isError ? (
				<LoadError
					mode="inline"
					message={getApiErrorMessage(query.error)}
					onRetry={() => void query.refetch()}
				/>
			) : show ? (
				grades.isFetchedAfterMount && grades.data ? (
					<GradebookView book={grades.data} />
				) : (
					<Skeleton className="h-40" />
				)
			) : list.data ? (
				<>
					{(id
						? [{ title: null, items: list.data.items }]
						: assignmentGroups(list.data.items)
					).map((group) => (
						<section key={group.title ?? id} className="space-y-2">
							{group.title && <h2 className="type-h3">{group.title}</h2>}
							<ul className="grid gap-3">
								{group.items.map((a) => (
									<li key={a.id}>
										<Link
											to={R.assignment(a.id)}
											className={`grid h-full min-w-0 gap-3 rounded-container border border-border-control ${
												a.status === 'Closed'
													? 'bg-surface-subtle/60'
													: 'bg-surface'
											} p-4 hover:border-brand-default focus-visible:outline-2 focus-visible:outline-focus-ring sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4`}
										>
											<div className="min-w-0">
												<div className="mb-2 flex flex-wrap items-center gap-2 type-caption">
													<AssignmentStatus assignment={a} />
													{id > 0 && (
														<span className="rounded-full bg-surface-subtle px-3 py-1 font-semibold text-text-secondary">
															{a.targetType === 'Group' &&
															a.targetGroupName
																? `${M.targets[a.targetType]} (${a.targetGroupName})`
																: M.targets[a.targetType]}
														</span>
													)}
													<span className="rounded-full bg-brand-subtle px-3 py-1 font-semibold text-brand-strong">
														{M.modes[a.mode]}
													</span>
												</div>
												<AssignmentHeading className="type-h3 wrap-anywhere">
													{a.title}
												</AssignmentHeading>
												<p className="wrap-anywhere text-sm text-text-secondary">
													{a.classroomName} ·{' '}
													{a.dueAt
														? M.dueAt + ' ' + formatDateTime(a.dueAt)
														: M.noDue}{' '}
													·{' '}
													{a.canManage
														? M.total(a.submissionCount)
														: M.tries(a.myAttemptCount, a.maxAttempts)}
												</p>
											</div>
											<span className="rounded-control bg-brand-strong px-4 py-3 text-center type-small font-bold text-white">
												{a.canManage
													? M.submissions
													: localize('View assignment', 'Mở bài tập')}
											</span>
										</Link>
									</li>
								))}
							</ul>
						</section>
					))}
					{!list.data.items.length &&
						(search.trim() || mode || status || page > 1 ? (
							<EmptyState
								variant="no-results"
								title={M.noMatches}
								onClearFilters={reset}
							/>
						) : (
							<EmptyState
								variant="none-yet"
								title={id ? M.emptyClass : M.empty}
								description={manager ? undefined : M.emptyHint}
							/>
						))}
					<Pagination {...pagination} totalCount={list.data.totalCount} />
				</>
			) : (
				<Skeleton className="h-40" />
			)}
			{create && manager && !room.data?.isArchived && (
				<AssignmentForm roomId={id} close={() => setCreate(false)} />
			)}
		</div>
	);
}
