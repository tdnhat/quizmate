import * as React from 'react';
import { Archive, Check, Flame, RefreshCw, Trash2, UserMinus } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { useSession } from '@/shared/auth/use-session';
import { CLASS_MEMBER_STATUS_META, getEnumMeta } from '@/shared/constants/enums';
import { cn } from '@/shared/lib/cn';
import { formatJoinCode } from '@/shared/lib/format';
import {
	Button,
	Card,
	ConfirmDialog,
	EmptyState,
	LoadError,
	PageHeader,
	Skeleton,
	StatusBadge,
} from '@/shared/ui';
import {
	useClassroomActionMutation,
	useClassroomDetailQuery,
	useClassroomGroupsQuery,
	useClassroomMembersQuery,
} from './classrooms.api';

type ClassTab = 'members' | 'groups';

export default function ClassroomDetailPage() {
	const { classroomId } = useParams();
	const navigate = useNavigate();
	const { activeRole } = useSession();
	const isTeacher = activeRole === 'Teacher' || activeRole === 'Admin';
	const [tab, setTab] = React.useState<ClassTab>('members');
	const [confirmArchive, setConfirmArchive] = React.useState(false);
	const [confirmDelete, setConfirmDelete] = React.useState(false);
	const [removeStudent, setRemoveStudent] = React.useState<{ id: number; name: string } | null>(null);

	const { data: classroom, isLoading, isError } = useClassroomDetailQuery(classroomId);
	const { data: members = [] } = useClassroomMembersQuery(classroomId);
	const { data: groups = [] } = useClassroomGroupsQuery(classroomId, isTeacher && tab === 'groups');
	const actions = useClassroomActionMutation(classroomId);

	if (isLoading) return <Skeleton className="h-64 w-full" />;
	if (isError || !classroom) {
		return <LoadError kind="not-found" title="Không tìm thấy lớp học" />;
	}

	return (
		<div className="space-y-6">
			<PageHeader
				title={classroom.name}
				description={classroom.description ?? undefined}
				breadcrumbs={[
					{ label: 'Lớp học', to: APP_ROUTES.classrooms },
					{ label: classroom.name },
				]}
				actions={
					isTeacher ? (
						<>
							<Button asChild variant="secondary">
								<Link to={APP_ROUTES.heatmap(classroom.id)}>
									<Flame className="size-4" aria-hidden="true" />
									<span>Bản đồ nhiệt</span>
								</Link>
							</Button>
							<Button asChild variant="secondary">
								<Link to={APP_ROUTES.classAssignments(classroom.id)}>Bài tập lớp</Link>
							</Button>
							<Button variant="ghost" onClick={() => setConfirmArchive(true)}>
								<Archive className="size-4" aria-hidden="true" />
								<span>{classroom.isArchived ? 'Kích hoạt lại' : 'Lưu trữ'}</span>
							</Button>
							<Button variant="danger" onClick={() => setConfirmDelete(true)}>
								<Trash2 className="size-4" aria-hidden="true" />
								<span>Xóa lớp</span>
							</Button>
						</>
					) : undefined
				}
				tabs={
					<div className="flex gap-1" role="tablist">
						<button
							type="button"
							role="tab"
							aria-selected={tab === 'members'}
							onClick={() => setTab('members')}
							className={cn(
								'min-h-[44px] border-b-2 px-4 text-sm font-medium cursor-pointer',
								tab === 'members' ? 'border-brand-default text-brand-strong font-semibold' : 'border-transparent text-text-subtle',
							)}
						>
							Thành viên ({members.length})
						</button>
						{isTeacher && (
							<button
								type="button"
								role="tab"
								aria-selected={tab === 'groups'}
								onClick={() => setTab('groups')}
								className={cn(
									'min-h-[44px] border-b-2 px-4 text-sm font-medium cursor-pointer',
									tab === 'groups' ? 'border-brand-default text-brand-strong font-semibold' : 'border-transparent text-text-subtle',
								)}
							>
								Nhóm học tập ({groups.length})
							</button>
						)}
					</div>
				}
			/>

			<Card className="flex flex-wrap items-center justify-between gap-4 p-4">
				<div>
					<p className="type-caption text-text-muted">Mã tham gia lớp học</p>
					<p className="join-code-display text-xl font-extrabold text-brand-strong">
						{formatJoinCode(classroom.joinCode)}
					</p>
				</div>
				{isTeacher && (
					<Button
						variant="secondary"
						size="sm"
						isLoading={actions.regenerateCode.isPending}
						onClick={() =>
							actions.regenerateCode.mutate(undefined, {
								onSuccess: () => toast.success('Đã tạo lại Mã tham gia'),
							})
						}
					>
						<RefreshCw className="size-4" aria-hidden="true" />
						<span>Tạo lại mã</span>
					</Button>
				)}
			</Card>

			{tab === 'members' && (
				members.length > 0 ? (
					<Card className="divide-y divide-border-subtle p-0 overflow-hidden">
						{members.map((member) => {
							const meta = getEnumMeta(CLASS_MEMBER_STATUS_META, member.status);
							const isPending = member.status === 'Pending';
							return (
								<div key={member.studentId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
									<div className="min-w-0">
										<p className="truncate font-semibold text-sm text-text-default">{member.displayName}</p>
										{member.email && <p className="type-caption text-text-muted">{member.email}</p>}
									</div>
									<div className="flex items-center gap-2">
										<StatusBadge label={meta.label} tone={meta.tone} />
										{isTeacher && isPending && (
											<Button
												variant="primary"
												size="sm"
												onClick={() =>
													actions.approveMember.mutate(member.studentId, {
														onSuccess: () => toast.success('Đã duyệt học sinh vào lớp'),
													})
												}
											>
												<Check className="size-4" aria-hidden="true" />
												<span>Duyệt</span>
											</Button>
										)}
										{isTeacher && (
											<Button
												variant="ghost"
												size="sm"
												onClick={() => setRemoveStudent({ id: member.studentId, name: member.displayName })}
											>
												<UserMinus className="size-4 text-danger-foreground" aria-hidden="true" />
											</Button>
										)}
									</div>
								</div>
							);
						})}
					</Card>
				) : (
					<EmptyState
						variant="no-data"
						title="Chưa có thành viên nào"
						description="Chia sẻ Mã tham gia phía trên để học sinh gia nhập lớp học."
					/>
				)
			)}

			{tab === 'groups' && (
				groups.length > 0 ? (
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{groups.map((group) => (
							<Card key={group.id} className="p-4">
								<p className="font-semibold text-text-default">{group.name}</p>
								<p className="type-caption text-text-muted">{group.memberCount ?? 0} thành viên</p>
							</Card>
						))}
					</div>
				) : (
					<EmptyState
						variant="no-data"
						title="Chưa có nhóm học tập"
						description="Phân nhóm giúp giao bài tập theo từng mức độ năng lực."
					/>
				)
			)}

			<ConfirmDialog
				open={confirmArchive}
				onOpenChange={setConfirmArchive}
				title={classroom.isArchived ? 'Kích hoạt lại lớp học?' : 'Lưu trữ lớp học?'}
				description={
					classroom.isArchived
						? 'Học sinh có thể tiếp tục xem và nộp bài trong lớp học này.'
						: 'Hãy kiểm tra các bài tập đang mở trước khi lưu trữ. Học sinh sẽ tạm thời không nộp bài mới.'
				}
				confirmLabel={classroom.isArchived ? 'Kích hoạt lại' : 'Xác nhận lưu trữ'}
				destructive={!classroom.isArchived}
				onConfirm={() => {
					const target = classroom.isArchived ? actions.reactivate : actions.archive;
					target.mutate(undefined, {
						onSuccess: () => {
							setConfirmArchive(false);
							toast.success(classroom.isArchived ? 'Đã kích hoạt lại lớp học' : 'Đã lưu trữ lớp học');
						},
					});
				}}
			/>

			<ConfirmDialog
				open={confirmDelete}
				onOpenChange={setConfirmDelete}
				title="Xóa lớp học?"
				description="Toàn bộ thành viên và bài tập gắn với lớp này sẽ bị ảnh hưởng. Hành động không thể hoàn tác."
				confirmLabel="Xóa lớp học"
				destructive
				onConfirm={() => {
					actions.remove.mutate(undefined, {
						onSuccess: () => {
							toast.success('Đã xóa lớp học');
							navigate(APP_ROUTES.classrooms, { replace: true });
						},
					});
				}}
			/>

			<ConfirmDialog
				open={Boolean(removeStudent)}
				onOpenChange={(open) => !open && setRemoveStudent(null)}
				title="Gỡ học sinh khỏi lớp?"
				description={removeStudent ? `${removeStudent.name} sẽ không còn truy cập bài tập của lớp này.` : ''}
				confirmLabel="Gỡ khỏi lớp"
				destructive
				onConfirm={() => {
					if (!removeStudent) return;
					actions.removeMember.mutate(removeStudent.id, {
						onSuccess: () => {
							setRemoveStudent(null);
							toast.success('Đã gỡ học sinh khỏi lớp');
						},
					});
				}}
			/>
		</div>
	);
}
