import { localize as t } from '@/lib/language';
import { StatusBadge } from '@/shared/ui/status-badge';
import { SearchBox } from '@/shared/ui/search-box';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { notify } from '@/shared/notify';
import { Copy, Archive, ArchiveRestore, Trash2, Pencil, RefreshCw } from '@/shared/icons';
import { RowActions } from '@/shared/ui/row-actions';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { Button } from '@/shared/ui/button';
import { ClassroomHeader } from '../views/classroom-header.view';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { CLASSROOM_MESSAGES as M } from '../configurations/messages.const';
import {
	useClassroom,
	useClassroomMembers,
	useClassroomGroups,
	useApproveMember,
} from '../hooks/classrooms.queries';
import type { Group } from '../models/response/classroom.response';
import type { Confirmation } from '../models/view/room-action.view';
import { RoomConfirmation } from './room-action.container';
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
	const [showGroups, setShowGroups] = useState(false);
	const [memberSearch, setMemberSearch] = useState('');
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
	const term = memberSearch.trim().toLowerCase();
	const visibleMembers = term
		? roster.filter((member) =>
				M.selectStudent(member.displayName, member.userName).toLowerCase().includes(term),
			)
		: roster;
	const names = new Map(roster.map((m) => [m.studentId, m.displayName || m.userName]));
	const sortedMembers = [...visibleMembers].sort(
		(a, b) => Number(b.status === 'Pending') - Number(a.status === 'Pending'),
	);
	const pendingCount = room.pendingMemberCount;
	const canEdit = manager && !room.isArchived;
	const depart = () => navigate(APP_ROUTES.classrooms, { replace: true });
	const modal = typeof dialog === 'object' ? dialog : null;
	return (
		<div className="page-data space-y-6">
			<section className="space-y-4">
				<ClassroomHeader
					room={room}
					manager={manager}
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
								<RowActions
									ariaLabel={UI_MESSAGES.common.actionsFor(room.name)}
									items={[
										...(canEdit
											? [
													{
														key: 'regenerate',
														label: M.regenerate,
														onSelect: () =>
															setDialog({
																action: 'regenerate',
																name: room.name,
															}),
													},
												]
											: []),
										{
											key: 'archive',
											label: room.isArchived ? M.restore : M.archive,
											icon: room.isArchived ? ArchiveRestore : Archive,
											onSelect: () =>
												setDialog({
													action: room.isArchived ? 'restore' : 'archive',
													name: room.name,
												}),
										},
										{
											key: 'delete',
											label: M.deleteRoom,
											icon: Trash2,
											tone: 'danger',
											onSelect: () =>
												setDialog({
													action: 'deleteRoom',
													name: room.name,
												}),
										},
									]}
								/>
							</div>
						) : (
							<RowActions
								ariaLabel={UI_MESSAGES.common.actionsFor(room.name)}
								items={[
									{
										key: 'leave',
										label: M.leave,
										tone: 'danger',
										onSelect: () =>
											setDialog({
												action: 'leave',
												name: room.name,
												target: user.id,
											}),
									},
								]}
							/>
						)
					}
				/>

				{canEdit && (
					<div className="flex flex-wrap items-center gap-3 rounded-container border border-brand-border bg-brand-subtle px-5 py-4 text-brand-on-subtle">
						<span className="text-sm font-medium text-text-secondary">
							{M.classCode}
						</span>
						<div className="flex flex-wrap items-center gap-2 sm:ml-auto">
							<strong className="rounded-control bg-surface px-4 py-2 font-mono text-xl tracking-widest text-brand-strong">
								{room.joinCode}
							</strong>
							<Button
								variant="outline"
								size="sm"
								aria-label={M.copyCode}
								onClick={async () => {
									try {
										await navigator.clipboard.writeText(room.joinCode);
										notify.success(M.copied);
									} catch {
										notify.error(M.copyFailed);
									}
								}}
							>
								<Copy aria-hidden="true" className="size-4" />
								{t('Copy', 'Sao chép')}
							</Button>
							<Button
								variant="outline"
								size="sm"
								onClick={() =>
									setDialog({
										action: 'regenerate',
										name: room.name,
									})
								}
							>
								<RefreshCw aria-hidden="true" className="size-4" />
								{t('Regenerate code', 'Tạo lại mã')}
							</Button>
						</div>
					</div>
				)}
			</section>
			<div className="min-w-0 space-y-4">
				{manager && (
					<div className="flex flex-nowrap gap-2 overflow-x-auto pb-1">
						{[M.members, M.groups].map((label, i) => {
							const active = showGroups === !!i;
							return (
								<Button
									key={label}
									variant={active ? 'default' : 'outline'}
									className={
										'shrink-0 whitespace-nowrap rounded-full ' +
										(active
											? 'border-brand-strong bg-brand-strong text-white hover:bg-brand-strong/90 hover:text-white'
											: '')
									}
									aria-pressed={active}
									onClick={() => setShowGroups(!!i)}
								>
									{label} ({i ? room.groupCount : room.activeMemberCount})
									{!i && pendingCount > 0 && (
										<span className="ml-1.5 rounded-full bg-warning-subtle px-2 py-0.5 text-xs font-semibold text-warning-foreground">
											{M.awaiting(pendingCount)}
										</span>
									)}
								</Button>
							);
						})}
						<Button
							variant="outline"
							asChild
							className="shrink-0 whitespace-nowrap rounded-full"
						>
							<Link to={APP_ROUTES.classAssignments(id) + '?book=1'}>
								{t('Gradebook', 'Sổ điểm')}
							</Link>
						</Button>
					</div>
				)}
				<section
					hidden={manager && showGroups}
					className="min-w-0 space-y-4 rounded-container border border-border-control bg-surface p-4"
				>
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h2 className="sr-only">
							{M.members} ({room.activeMemberCount})
						</h2>
					</div>
					{!!roster.length && !members.isError && (
						<SearchBox
							ariaLabel={M.searchMembers}
							placeholder={M.searchMembers}
							value={memberSearch}
							onChange={setMemberSearch}
						/>
					)}
					{approve.error && <p role="alert">{getApiErrorMessage(approve.error)}</p>}
					{members.isError ? (
						<LoadError mode="inline" onRetry={() => void members.refetch()} />
					) : members.isLoading ? (
						<Skeleton className="h-24 w-full" />
					) : !roster.length ? (
						<p className="text-text-secondary">{M.noMembers}</p>
					) : !visibleMembers.length ? (
						<p role="status">{M.noMemberMatches}</p>
					) : (
						<>
							<div className="hidden overflow-x-auto md:block">
								<table className="w-full text-left text-sm">
									<thead className="border-b border-border-default bg-surface-subtle text-xs font-semibold text-text-secondary">
										<tr>
											<th scope="col" className="px-4 py-3">
												{M.members}
											</th>
											<th scope="col" className="px-4 py-3">
												{t('Status', 'Trạng thái')}
											</th>
											<th scope="col" className="px-4 py-3 text-right">
												{t('Actions', 'Thao tác')}
											</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-border-subtle">
										{sortedMembers.map((m) => (
											<tr
												key={m.studentId}
												className={
													m.status === 'Pending'
														? 'bg-warning-subtle/30'
														: ''
												}
											>
												<td className="px-4 py-3 font-medium wrap-anywhere">
													{M.selectStudent(m.displayName, m.userName)}
												</td>
												<td className="px-4 py-3">
													{m.status === 'Pending' ? (
														<StatusBadge tone="warning">
															{M.pending}
														</StatusBadge>
													) : (
														<StatusBadge tone="success">
															{t('Active', 'Đang học')}
														</StatusBadge>
													)}
												</td>
												<td className="px-4 py-3 text-right">
													{canEdit ? (
														<div className="inline-flex items-center justify-end gap-2">
															{m.status === 'Pending' && (
																<Button
																	size="sm"
																	disabled={approve.isPending}
																	onClick={() =>
																		approve.mutate(m.studentId)
																	}
																>
																	{M.approve}
																</Button>
															)}
															<RowActions
																ariaLabel={UI_MESSAGES.common.actionsFor(
																	M.selectStudent(
																		m.displayName,
																		m.userName,
																	),
																)}
																disabled={approve.isPending}
																items={[
																	{
																		key: 'remove',
																		tone: 'danger',
																		label: M.remove,
																		onSelect: () =>
																			setDialog({
																				action: 'remove',
																				target: m.studentId,
																				name:
																					m.displayName ||
																					m.userName,
																			}),
																	},
																]}
															/>
														</div>
													) : (
														<span className="text-text-secondary">
															—
														</span>
													)}
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
							<ul className="divide-y divide-border-subtle md:hidden">
								{sortedMembers.map((m) => (
									<li
										key={m.studentId}
										className={
											'flex flex-wrap items-center justify-between gap-2 p-3 ' +
											(m.status === 'Pending' ? 'bg-warning-subtle/40' : '')
										}
									>
										<div className="min-w-0 space-y-1 break-words">
											<p>{M.selectStudent(m.displayName, m.userName)}</p>
											{m.status === 'Pending' ? (
												<StatusBadge tone="warning">
													{M.pending}
												</StatusBadge>
											) : (
												<StatusBadge tone="success">
													{t('Active', 'Đang học')}
												</StatusBadge>
											)}
										</div>
										{canEdit && (
											<div className="flex items-center gap-2">
												{m.status === 'Pending' && (
													<Button
														size="sm"
														disabled={approve.isPending}
														onClick={() => approve.mutate(m.studentId)}
													>
														{M.approve}
													</Button>
												)}
												<RowActions
													ariaLabel={UI_MESSAGES.common.actionsFor(
														M.selectStudent(m.displayName, m.userName),
													)}
													disabled={approve.isPending}
													items={[
														{
															key: 'remove',
															tone: 'danger',
															label: M.remove,
															onSelect: () =>
																setDialog({
																	action: 'remove',
																	target: m.studentId,
																	name:
																		m.displayName || m.userName,
																}),
														},
													]}
												/>
											</div>
										)}
									</li>
								))}
							</ul>
						</>
					)}
				</section>
				{manager && (
					<section
						hidden={!showGroups}
						className="min-w-0 space-y-3 rounded-container border border-border-control bg-surface p-4"
					>
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h2 className="type-h3">{M.groups}</h2>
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
							<ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
								{groups.data.map((g) => (
									<li
										key={g.id}
										className="flex flex-col gap-2 rounded-container border border-border-control bg-surface-subtle/40 p-4 wrap-anywhere"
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
											<div className="mt-auto flex flex-wrap gap-2 pt-2">
												<Button
													variant="outline"
													disabled={!members.isSuccess}
													onClick={() => setDialog({ members: g })}
												>
													{M.groupMembers}
												</Button>
												<RowActions
													ariaLabel={UI_MESSAGES.common.actionsFor(
														g.name,
													)}
													items={[
														{
															key: 'edit',
															label: M.edit,
															icon: Pencil,
															onSelect: () => setDialog({ edit: g }),
														},
														{
															key: 'delete',
															label: M.removeGroup,
															icon: Trash2,
															tone: 'danger',
															onSelect: () =>
																setDialog({
																	action: 'removeGroup',
																	name: g.name,
																	target: g.id,
																}),
														},
													]}
												/>
											</div>
										)}
									</li>
								))}
							</ul>
						)}
					</section>
				)}
			</div>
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
