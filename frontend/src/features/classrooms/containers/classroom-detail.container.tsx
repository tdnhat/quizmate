import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { CLASSROOM_MESSAGES as M } from '../configurations/messages.const';
import {
	useClassroom,
	useClassroomMembers,
	useClassroomGroups,
	useApproveMember,
} from '../hooks/classrooms.queries';
import type { Group } from '../models/classrooms';
import { RoomConfirmation, type Confirmation } from './room-action.container';
import { RoomForm } from './room-form.container';
import { GroupForm, GroupMembersForm } from './group-form.container';
import { StartLive } from './start-live.container';

type Dialog =
	| 'edit'
	| 'live'
	| 'newGroup'
	| { edit: Group }
	| { members: Group }
	| Confirmation
	| null;
export function ClassroomDetailContainer() {
	const { classroomId } = useParams();
	const id = parseEntityId(classroomId) ?? 0;
	return <RoomDetail key={id} id={id} />;
}
function RoomDetail({ id }: { id: number }) {
	const { user } = useSession();
	const navigate = useNavigate();
	const [dialog, setDialog] = useState<Dialog>(null);
	const close = () => setDialog(null);
	const query = useClassroom(id);
	const room = query.data;
	const manager = isAdmin(user) || (hasRole(user, 'Teacher') && room?.teacherId === user?.id);
	const members = useClassroomMembers(id, !!room && !query.isError);
	const groups = useClassroomGroups(id, !!room && manager && !query.isError);
	const approve = useApproveMember(id);
	if (!id || query.isError)
		return (
			<LoadError
				mode="page"
				message={M.notFound}
				onRetry={id ? () => void query.refetch() : undefined}
			/>
		);
	if (!room || !user) return <Skeleton className="m-4 h-40" />;
	const roster = members.data ?? [];
	const names = new Map(roster.map((m) => [m.studentId, m.displayName || m.userName]));
	const canEdit = manager && !room.isArchived;
	const depart = () => navigate(APP_ROUTES.classrooms, { replace: true });
	const modal = typeof dialog === 'object' ? dialog : null;
	return (
		<div className="container mx-auto max-w-5xl space-y-6 p-4">
			<PageHeader
				title={room.name}
				subtitle={room.description || undefined}
				eyebrow={[
					room.teacherDisplayName,
					room.subjectName,
					room.isArchived ? M.archived : null,
				]
					.filter(Boolean)
					.join(' · ')}
				breadcrumbs={[{ label: M.title, to: APP_ROUTES.classrooms }, { label: room.name }]}
				actions={
					manager ? (
						<div className="flex flex-wrap gap-2">
							{canEdit && (
								<>
									<Button onClick={() => setDialog('live')}>{M.live}</Button>
									<Button variant="outline" onClick={() => setDialog('edit')}>
										{M.edit}
									</Button>
								</>
							)}
							<Button
								variant="outline"
								onClick={() =>
									setDialog({
										action: room.isArchived ? 'restore' : 'archive',
										name: room.name,
									})
								}
							>
								{room.isArchived ? M.restore : M.archive}
							</Button>
							<Button
								variant="ghost"
								className="text-danger"
								onClick={() => setDialog({ action: 'deleteRoom', name: room.name })}
							>
								{M.deleteRoom}
							</Button>
						</div>
					) : (
						<Button
							variant="outline"
							onClick={() =>
								setDialog({ action: 'leave', name: room.name, target: user.id })
							}
						>
							{M.leave}
						</Button>
					)
				}
			/>
			<nav aria-label={M.title} className="flex flex-wrap gap-2">
				<Button variant="secondary" aria-current="page">
					{M.members}
				</Button>
				<Button asChild variant="outline">
					<Link to={APP_ROUTES.classAssignments(id)}>{M.assignments}</Link>
				</Button>
				{manager && (
					<Button asChild variant="outline">
						<Link to={APP_ROUTES.heatmap(id)}>{M.heatmap}</Link>
					</Button>
				)}
			</nav>
			{canEdit && (
				<div className="flex flex-wrap items-center gap-3 rounded-lg border border-border-default bg-surface p-4">
					<span className="text-sm text-text-secondary">{M.classCode}</span>
					<strong className="font-mono text-lg tracking-widest">{room.joinCode}</strong>
					<Button
						variant="outline"
						onClick={() => setDialog({ action: 'regenerate', name: room.name })}
					>
						{M.regenerate}
					</Button>
				</div>
			)}
			<section className="space-y-3">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2 className="text-lg font-semibold">
						{M.members} ({room.activeMemberCount})
					</h2>
					<Button
						variant="outline"
						disabled={members.isFetching || query.isFetching}
						onClick={() => {
							void query.refetch();
							void members.refetch();
							if (manager) void groups.refetch();
						}}
					>
						{M.refresh}
					</Button>
				</div>
				{approve.error && <p role="alert">{getApiErrorMessage(approve.error)}</p>}
				{members.isError ? (
					<LoadError mode="inline" onRetry={() => void members.refetch()} />
				) : members.isLoading ? (
					<Skeleton className="h-24 w-full" />
				) : !roster.length ? (
					<p className="text-text-secondary">{M.noMembers}</p>
				) : (
					<ul className="divide-y divide-border-subtle rounded-lg border border-border-default bg-surface">
						{roster.map((m) => (
							<li
								key={m.studentId}
								className="flex flex-wrap items-center justify-between gap-2 p-3"
							>
								<div className="min-w-0 break-words">
									<p>{M.selectStudent(m.displayName, m.userName)}</p>
									{m.status === 'Pending' && (
										<span className="text-sm text-text-secondary">
											{M.pending}
										</span>
									)}
								</div>
								{canEdit && (
									<div className="flex gap-2">
										{m.status === 'Pending' && (
											<Button
												disabled={approve.isPending}
												onClick={() => approve.mutate(m.studentId)}
											>
												{M.approve}
											</Button>
										)}
										<Button
											variant="outline"
											disabled={approve.isPending}
											onClick={() =>
												setDialog({
													action: 'remove',
													target: m.studentId,
													name: m.displayName || m.userName,
												})
											}
										>
											{M.remove}
										</Button>
									</div>
								)}
							</li>
						))}
					</ul>
				)}
			</section>
			{manager && (
				<section className="space-y-3">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h2 className="text-lg font-semibold">{M.groups}</h2>
						{canEdit && (
							<Button
								variant="outline"
								disabled={!members.isSuccess}
								onClick={() => setDialog('newGroup')}
							>
								{M.newGroup}
							</Button>
						)}
					</div>
					{groups.isError ? (
						<LoadError mode="inline" onRetry={() => void groups.refetch()} />
					) : groups.isLoading ? (
						<Skeleton className="h-24 w-full" />
					) : !groups.data?.length ? (
						<p className="text-text-secondary">{M.noGroups}</p>
					) : (
						<ul className="space-y-3">
							{groups.data.map((g) => (
								<li
									key={g.id}
									className="space-y-2 rounded-lg border border-border-default bg-surface p-4"
								>
									<h3 className="break-words font-semibold">{g.name}</h3>
									{g.description && (
										<p className="break-words text-sm">{g.description}</p>
									)}
									<p className="text-sm text-text-secondary">
										{g.studentIds.length
											? g.studentIds
													.map((i) => names.get(i))
													.filter(Boolean)
													.join(', ') || M.count(g.studentIds.length)
											: M.emptyGroup}
									</p>
									{canEdit && (
										<div className="flex flex-wrap gap-2">
											<Button
												variant="outline"
												disabled={!members.isSuccess}
												onClick={() => setDialog({ members: g })}
											>
												{M.groupMembers}
											</Button>
											<Button
												variant="outline"
												onClick={() => setDialog({ edit: g })}
											>
												{M.edit}
											</Button>
											<Button
												variant="ghost"
												className="text-danger"
												onClick={() =>
													setDialog({
														action: 'removeGroup',
														name: g.name,
														target: g.id,
													})
												}
											>
												{M.removeGroup}
											</Button>
										</div>
									)}
								</li>
							))}
						</ul>
					)}
				</section>
			)}
			{canEdit && dialog === 'edit' && <RoomForm room={room} close={close} done={close} />}
			{canEdit && dialog === 'live' && <StartLive id={id} close={close} />}
			{canEdit && dialog === 'newGroup' && (
				<GroupForm roomId={id} members={roster} close={close} />
			)}
			{canEdit && modal && 'edit' in modal && (
				<GroupForm roomId={id} members={roster} group={modal.edit} close={close} />
			)}
			{canEdit && modal && 'members' in modal && (
				<GroupMembersForm
					roomId={id}
					members={roster}
					group={modal.members}
					close={close}
				/>
			)}
			{modal && 'action' in modal && (
				<RoomConfirmation id={id} request={modal} close={close} depart={depart} />
			)}
		</div>
	);
}
export default ClassroomDetailContainer;
