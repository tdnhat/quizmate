import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { Tabs, TabsPanel } from '@/shared/ui/tabs';
import { PageHeader } from '@/shared/ui/page-header';
import { Pagination } from '@/shared/ui/pagination';
import { SearchBox } from '@/shared/ui/search-box';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { CLASSROOM_MESSAGES as M } from '../configurations/messages.const';
import { useClassrooms } from '../hooks/classrooms.queries';
import { JoinForm, RoomForm } from './room-form.container';
import { RoomConfirmation } from './room-action.container';
import type { Classroom } from '../models/classrooms';

export function ClassroomsContainer() {
	const { user } = useSession();
	const navigate = useNavigate();
	const [params, setParams] = useSearchParams();
	const canTeach = isAdmin(user) || hasRole(user, 'Teacher');
	const teaching =
		canTeach &&
		(params.get('tab') ?? (user?.defaultPersona === 'Student' ? 'enrolled' : 'teaching')) ===
			'teaching';
	const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
	const search = params.get('search') ?? '';
	const includeArchived = params.get('archived') === '1';
	const list = useClassrooms(teaching, { page, pageSize: 12, search, includeArchived });
	const [dialog, setDialog] = useState<'new' | 'join' | Classroom | null>(null);
	const close = () => setDialog(null);
	const done = (id: number) => navigate(APP_ROUTES.classroom(id));
	const change = (key: string, value: string) => {
		const next = new URLSearchParams(params);
		next.delete('page');
		if (value) next.set(key, value);
		else next.delete(key);
		setParams(next, { replace: true });
	};
	const classroomList = (
		<div className="space-y-5">
			<div className="flex flex-wrap items-center gap-3">
				<SearchBox
					key={String(teaching)}
					className="min-w-0 flex-1"
					ariaLabel={M.search}
					placeholder={M.search}
					value={search}
					onChange={(v) => change('search', v)}
				/>
				<div className="flex items-center gap-2">
					<Checkbox
						id="include-archived"
						aria-label={M.archives}
						checked={includeArchived}
						onCheckedChange={(v) => change('archived', v ? '1' : '')}
					/>
					<label htmlFor="include-archived">{M.archives}</label>
				</div>
				<Button
					variant="outline"
					disabled={list.isFetching}
					onClick={() => void list.refetch()}
				>
					{M.refresh}
				</Button>
			</div>
			{list.isError ? (
				<LoadError mode="inline" onRetry={() => void list.refetch()} />
			) : !list.data ? (
				<Skeleton className="h-28 w-full" />
			) : (
				<>
					{!list.data.items.length && (
						<p role="status">
							{search || page > 1
								? M.none
								: teaching
									? M.emptyTeaching
									: M.emptyEnrolled}
						</p>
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
												room.subjectName,
												M.count(room.activeMemberCount),
												teaching && room.pendingMemberCount > 0
													? M.awaiting(room.pendingMemberCount)
													: null,
												room.isArchived ? M.archived : null,
											]
												.filter(Boolean)
												.join(' · ')}
										</p>
									</div>
									{waiting && (
										<div className="flex flex-wrap items-center gap-2">
											<span>{M.pending}</span>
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
					<Pagination
						page={page}
						pageSize={12}
						totalCount={list.data.totalCount}
						onPageChange={(v) => change('page', String(v))}
					/>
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
					onValueChange={(tab) => setParams({ tab })}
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
						setParams({ tab: 'enrolled' });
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
