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
	const [book, setBook] = useState(false);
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
		<div className="page-data space-y-6">
			{id && room.data ? (
				<ClassroomHeader
					room={room.data}
					manager={manager}
					section={show ? M.book : M.title}
					actions={
						manager && (
							<div className="flex flex-wrap gap-2">
								<Button variant="outline" onClick={() => setBook(!book)}>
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
				<PageHeader title={M.mine} />
			)}
			{!show && (
				<ListToolbar
					searchLabel={M.search}
					search={search}
					fields={[
						{
							key: 'status',
							label: M.status,
							value: status ?? '',
							options: { '': M.allStatuses, Published: M.published, Closed: M.closed },
						},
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
							{group.title && (
								<h2 className="font-semibold text-lg">{group.title}</h2>
							)}
							<ul className="divide-y divide-border-default">
								{group.items.map((a) => (
									<li key={a.id}>
										<Link
											to={R.assignment(a.id)}
											className="grid min-w-0 gap-2 rounded-md py-4 hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4"
										>
											<div className="min-w-0">
												<AssignmentHeading className="wrap-anywhere font-semibold">
													{a.title}
												</AssignmentHeading>
												<p className="wrap-anywhere text-sm text-text-secondary">
													{a.classroomName} · {M.modes[a.mode]} ·{' '}
													<AssignmentStatus assignment={a} />
												</p>
											</div>
											<div className="flex flex-wrap justify-between gap-2 text-sm tabular-nums sm:block sm:text-right">
												{a.dueAt
													? M.dueAt + ' ' + formatDateTime(a.dueAt)
													: M.noDue}
												<p>
													{a.canManage
														? M.total(a.submissionCount)
														: M.tries(a.myAttemptCount, a.maxAttempts)}
												</p>
											</div>
										</Link>
									</li>
								))}
							</ul>
						</section>
					))}
					{!list.data.items.length && (
						search.trim() || mode || status || page > 1 ? (
							<EmptyState variant="no-results" title={M.noMatches} onClearFilters={reset} />
						) : (
							<EmptyState
								variant="none-yet"
								title={id ? M.emptyClass : M.empty}
								description={manager ? undefined : M.emptyHint}
							/>
						)
					)}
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
