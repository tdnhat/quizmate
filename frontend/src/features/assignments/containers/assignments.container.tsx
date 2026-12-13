import { EmptyState } from '@/shared/ui/empty-state';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { useClassroom } from '@/features/classrooms';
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
import { availability } from '../configurations/assignment.schema';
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
	const [page, setPage] = useState(1);
	const [book, setBook] = useState(false);
	const [create, setCreate] = useState(false);
	const manager =
		!!room.data &&
		(isAdmin(user) || (hasRole(user, 'Teacher') && room.data.teacherId === user?.id));
	const show = book && manager;
	const list = useAssignments(id, page, !show && (!id || (!!room.data && !room.isError)));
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
			<PageHeader
				title={show ? M.book : id ? M.title : M.mine}
				breadcrumbs={
					id
						? [
								{ label: UI_MESSAGES.breadcrumb.classrooms, to: R.classrooms },
								{ label: room.data?.name ?? M.members, to: R.classroom(id) },
								{ label: show ? M.book : M.title },
							]
						: undefined
				}
				actions={
					<div className="flex flex-wrap gap-2">
						{manager && (
							<Button variant="outline" onClick={() => setBook(!book)}>
								{show ? M.title : M.book}
							</Button>
						)}
						{manager && !room.data?.isArchived && (
							<Button onClick={() => setCreate(true)}>{M.create}</Button>
						)}
						<Button
							variant="outline"
							disabled={query.isFetching}
							onClick={() => void query.refetch()}
						>
							{M.refresh}
						</Button>
					</div>
				}
			/>
			{query.isError ? (
				<LoadError
					mode="inline"
					message={getApiErrorMessage(query.error)}
					onRetry={() => void query.refetch()}
				/>
			) : show ? (
				grades.data ? (
					<GradebookView book={grades.data} />
				) : (
					<Skeleton className="h-40" />
				)
			) : list.data ? (
				<>
					<ul className="divide-y divide-border-default">
						{list.data.items.map((a) => (
							<li key={a.id}>
								<Link
									to={R.assignment(a.id)}
									className="flex flex-wrap items-center justify-between gap-3 py-4 hover:underline"
								>
									<div className="min-w-0">
										<h2 className="break-words font-semibold">{a.title}</h2>
										<p className="text-sm">
											{a.classroomName} · {M.modes[a.mode]} ·{' '}
											{availability(a)}
										</p>
									</div>
									<div className="text-sm">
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
					{!list.data.items.length && (
						<EmptyState
							variant="none-yet"
							title={id ? M.emptyClass : M.empty}
							description={manager ? undefined : M.emptyHint}
						/>
					)}
					<Pagination
						page={page}
						pageSize={12}
						totalCount={list.data.totalCount}
						onPageChange={setPage}
					/>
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
