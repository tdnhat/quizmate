import { subjectLabel } from '@/features/curriculum';
import { StatusBadge } from '@/shared/ui/status-badge';
import { useListParams } from '@/shared/hooks/use-list-params';
import { ListToolbar } from '@/shared/ui/list-toolbar';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { Tabs, TabsPanel } from '@/shared/ui/tabs';
import { PageHeader } from '@/shared/ui/page-header';
import { Pagination } from '@/shared/ui/pagination';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { CLASSROOM_MESSAGES as M } from '../configurations/messages.const';
import { useClassrooms } from '../hooks/classrooms.queries';
import { JoinForm, RoomForm } from './room-form.container';
import { RoomConfirmation } from './room-action.container';
import type { Classroom } from '../models/response/classroom.response';

export function ClassroomsContainer() {
	const { user } = useSession();
	const navigate = useNavigate();
	const { params, change, clear, pagination } = useListParams();
	const canTeach = isAdmin(user) || hasRole(user, 'Teacher');
	const teaching =
		canTeach &&
		(params.get('tab') ?? (user?.defaultPersona === 'Student' ? 'enrolled' : 'teaching')) ===
			'teaching';
	const { page, pageSize } = pagination;
	const reset = () => clear(['search', 'archived']);
	const search = params.get('search') ?? '';
	const includeArchived = params.get('archived') === '1';
	const list = useClassrooms(teaching, { page, pageSize, search: search.trim(), includeArchived });
	const [dialog, setDialog] = useState<'new' | 'join' | Classroom | null>(null);
	const close = () => setDialog(null);
	const done = (id: number) => navigate(APP_ROUTES.classroom(id));
	const classroomList = (
		<div className="space-y-5">
			<ListToolbar
				searchLabel={M.search}
				search={search}
				fields={[{
					key: 'archived',
					label: M.visibility,
					value: includeArchived ? '1' : '',
					options: { '': M.activeOnly, '1': M.archives },
				}]}
				onChange={change}
				onClear={reset}
			/>
			{list.isError ? (
				<LoadError mode="inline" onRetry={() => void list.refetch()} />
			) : !list.data ? (
				<Skeleton className="h-28 w-full" />
			) : (
				<>
					{!list.data.items.length && (
						search.trim() || page > 1 ? (
							<EmptyState variant="no-results" title={M.none} onClearFilters={reset} />
						) : (
							<EmptyState variant="none-yet" title={teaching ? M.emptyTeaching : M.emptyEnrolled} />
						)
					)}
					<ul className="divide-y divide-border-subtle rounded-lg border border-border-default bg-surface">
						{list.data.items.map((room) => {
							const waiting = !teaching && room.membershipStatus === 'Pending';
							return (
								<li
									key={room.id}
									className="flex flex-wrap items-center justify-between gap-3 p-4"
								>
									<div className="min-w-0 space-y-1">
										<h2 className="break-words font-semibold">
											{waiting ? (
												room.name
											) : (
												<Link
													className="text-brand hover:underline"
													to={APP_ROUTES.classroom(room.id)}
												>
													{room.name}
												</Link>
											)}
										</h2>
										<p className="text-sm text-text-secondary">
											{[
												room.teacherDisplayName,
												subjectLabel(room.subjectName),
												M.count(room.activeMemberCount),
												teaching && room.pendingMemberCount > 0
													? M.awaiting(room.pendingMemberCount)
													: null,
											]
												.filter(Boolean)
												.join(' · ')}
										</p>
									</div>
									{room.isArchived && <StatusBadge>{M.archived}</StatusBadge>}
									{waiting && (
										<div className="flex flex-wrap items-center gap-2">
											<StatusBadge tone="warning">{M.pending}</StatusBadge>
											<Button
												variant="outline"
												onClick={() => setDialog(room)}
											>
												{M.withdraw}
											</Button>
										</div>
									)}
								</li>
							);
						})}
					</ul>
					<Pagination {...pagination} totalCount={list.data.totalCount} />
				</>
			)}
		</div>
	);

	return (
		<div className="page-data space-y-5">
			<PageHeader
				title={M.title}
				actions={
					<div className="flex flex-wrap gap-2">
						<Button
							variant={canTeach ? 'outline' : 'default'}
							onClick={() => setDialog('join')}
						>
							{M.join}
						</Button>
						{canTeach && <Button onClick={() => setDialog('new')}>{M.newRoom}</Button>}
					</div>
				}
			/>
			{canTeach ? (
				<Tabs
					label={M.title}
					value={teaching ? 'teaching' : 'enrolled'}
					onValueChange={(tab) => change('tab', tab)}
					items={[
						{ value: 'teaching', label: M.teaching },
						{ value: 'enrolled', label: M.enrolled },
					]}
				>
					<TabsPanel value="teaching">{teaching && classroomList}</TabsPanel>
					<TabsPanel value="enrolled">{!teaching && classroomList}</TabsPanel>
				</Tabs>
			) : (
				classroomList
			)}
			{dialog === 'new' && canTeach && <RoomForm close={close} done={done} />}
			{dialog === 'join' && (
				<JoinForm
					close={close}
					done={done}
					pending={() => {
						close();
						change('tab', 'enrolled');
						notify.success(M.pending);
					}}
				/>
			)}
			{dialog && typeof dialog === 'object' && user && (
				<RoomConfirmation
					id={dialog.id}
					request={{ action: 'withdraw', name: dialog.name, target: user.id }}
					close={close}
					depart={close}
				/>
			)}
		</div>
	);
}
export default ClassroomsContainer;
