import { localize as t } from '@/lib/language';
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
	const list = useClassrooms(teaching, {
		page,
		pageSize,
		search: search.trim(),
		includeArchived,
	});
	const [dialog, setDialog] = useState<'new' | 'join' | Classroom | null>(null);
	const close = () => setDialog(null);
	const done = (id: number) => navigate(APP_ROUTES.classroom(id));
	const classroomList = (
		<div className="space-y-5">
			<details open={!!search || includeArchived}>
				<summary className="w-fit cursor-pointer rounded-control border bg-surface px-3 py-2 type-small">
					{M.search}
				</summary>
				<ListToolbar
					searchLabel={M.search}
					search={search}
					fields={[
						{
							key: 'archived',
							label: M.visibility,
							value: includeArchived ? '1' : '',
							options: { '': M.activeOnly, '1': M.archives },
						},
					]}
					onChange={change}
					onClear={reset}
				/>
			</details>
			{list.isError ? (
				<LoadError mode="inline" onRetry={() => void list.refetch()} />
			) : !list.data ? (
				<Skeleton className="h-28 w-full" />
			) : (
				<>
					{!list.data.items.length &&
						(search.trim() || page > 1 ? (
							<EmptyState
								variant="no-results"
								title={M.none}
								onClearFilters={reset}
							/>
						) : (
							<EmptyState
								variant="none-yet"
								title={teaching ? M.emptyTeaching : M.emptyEnrolled}
							/>
						))}
					<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{list.data.items.map((room) => {
							const waiting = !teaching && room.membershipStatus === 'Pending';
							const groupCountLabel =
								room.groupCount === 1
									? t('1 group', '1 nhóm')
									: `${room.groupCount} ${t('groups', 'nhóm')}`;
							return (
								<li
									key={room.id}
									className="flex min-w-0 flex-col gap-3 rounded-container border border-border-control bg-surface p-4 focus-within:border-brand-default"
								>
									<div className="flex flex-wrap items-center justify-between gap-2 text-xs">
										{room.isArchived ? (
											<StatusBadge>{M.archived}</StatusBadge>
										) : waiting ? (
											<StatusBadge tone="warning">{M.pending}</StatusBadge>
										) : (
											<StatusBadge tone="success">
												{t('Active', 'Đang hoạt động')}
											</StatusBadge>
										)}
										{teaching && room.joinCode && (
											<span className="ms-auto rounded-control bg-brand-subtle px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-brand-strong">
												{room.joinCode}
											</span>
										)}
									</div>
									<div className="min-w-0 space-y-1">
										{room.subjectName && (
											<span className="inline-block max-w-full rounded-pill bg-brand-subtle px-3 py-0.5 text-xs font-semibold text-brand-on-subtle wrap-anywhere">
												{subjectLabel(room.subjectName)}
											</span>
										)}
										<h2 className="type-h3 wrap-anywhere">
											{waiting ? (
												room.name
											) : (
												<Link
													className="hover:text-brand-strong hover:underline"
													to={APP_ROUTES.classroom(room.id)}
												>
													{room.name}
												</Link>
											)}
										</h2>
										<p className="text-sm text-text-secondary">
											{room.teacherDisplayName}
										</p>
										<p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-secondary tabular-nums">
											<span>{M.count(room.activeMemberCount)}</span>
											<span aria-hidden="true">·</span>
											<span>{groupCountLabel}</span>
											{teaching && room.pendingMemberCount > 0 && (
												<span className="rounded-full bg-warning-subtle px-2 py-0.5 font-semibold text-warning-foreground">
													{room.pendingMemberCount} · {M.pending}
												</span>
											)}
										</p>
									</div>
									{!waiting && (
										<div className="mt-auto flex flex-wrap gap-2 border-t border-border-subtle pt-3">
											<Button
												asChild
												variant="outline"
												className="min-h-11 flex-1"
											>
												<Link to={APP_ROUTES.classroom(room.id)}>
													{t('Enter class', 'Vào lớp')}
												</Link>
											</Button>
											{teaching && (
												<Button
													variant="outline"
													asChild
													className="min-h-11 rounded-control"
												>
													<Link to={APP_ROUTES.heatmap(room.id)}>
														{M.skills}
													</Link>
												</Button>
											)}
										</div>
									)}
									{waiting && (
										<div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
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
			<section>
				<PageHeader
					title={t('My classes', 'Lớp học của tôi')}
					subtitle={
						teaching
							? t(
									'Manage your classes, assignments and student progress.',
									'Quản lý lớp, giao bài và theo dõi tiến độ học sinh.',
								)
							: t(
									'Open a class or join one with an invitation code.',
									'Mở lớp đang học hoặc tham gia lớp bằng mã mời.',
								)
					}
					actions={
						<div className="flex flex-wrap gap-2">
							<Button
								variant={canTeach ? 'outline' : 'default'}
								onClick={() => setDialog('join')}
							>
								{M.join}
							</Button>
							{canTeach && (
								<Button onClick={() => setDialog('new')}>{M.newRoom}</Button>
							)}
						</div>
					}
				/>
			</section>
			{canTeach ? (
				<Tabs
					listClassName="gap-2 border-0 max-sm:grid max-sm:grid-cols-2 [&_button]:rounded-full [&_button]:border max-sm:[&_button]:min-w-0 max-sm:[&_button]:w-full [&_button[aria-selected=true]]:bg-brand-strong [&_button[aria-selected=true]]:text-white"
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
