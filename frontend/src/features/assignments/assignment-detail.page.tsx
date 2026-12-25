import * as React from 'react';
import { Lock, Play, Trash2, Unlock } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { PageTopbar } from '@/layouts/app-shell';
import { useSession } from '@/shared/auth/use-session';
import { ASSIGNMENT_MODE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { formatLocalDateTime } from '@/shared/lib/format';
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
	useAssignmentActionsMutation,
	useAssignmentDetailQuery,
	useAssignmentSubmissionsQuery,
} from './assignments.api';

export default function AssignmentDetailPage() {
	const { assignmentId } = useParams();
	const navigate = useNavigate();
	const { activeRole } = useSession();
	const isTeacher = activeRole === 'Teacher' || activeRole === 'Admin';
	const [confirmDelete, setConfirmDelete] = React.useState(false);

	const { data: assignment, isLoading, isError } = useAssignmentDetailQuery(assignmentId);
	const { data: submissions = [] } = useAssignmentSubmissionsQuery(assignmentId, isTeacher);
	const actions = useAssignmentActionsMutation(assignmentId);

	if (isLoading) return <Skeleton className="h-64 w-full" />;
	if (isError || !assignment) {
		return <LoadError kind="not-found" title="Không tìm thấy bài tập" />;
	}

	const isClosed = assignment.status === 'Closed';
	const isStudent = activeRole === 'Student';

	if (isStudent) {
		return (
			<div className="mx-auto max-w-4xl space-y-6">
				<PageTopbar items={[{ label: 'Bài tập của tôi', to: APP_ROUTES.assignments }, { label: assignment.title }]} />
				<nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1.5 text-xs text-text-muted md:hidden">
					<Link to={APP_ROUTES.assignments} className="hover:text-brand-strong transition-colors">
						Bài tập của tôi
					</Link>
					<span aria-hidden="true">›</span>
					<span className="truncate font-medium text-text-subtle">{assignment.title}</span>
				</nav>
				<Card variant="hero" className="space-y-5">
					<div className="flex flex-wrap items-center gap-2">
						{assignment.classroomName && <StatusBadge tone="info" label={assignment.classroomName} />}
						<StatusBadge label={`Chế độ ${getEnumLabel(ASSIGNMENT_MODE_LABELS, assignment.mode, 'Luyện tập')}`} tone="neutral" />
						<StatusBadge label={isClosed ? 'Đã đóng' : 'Đang mở'} tone={isClosed ? 'neutral' : 'success'} />
					</div>
					<h1 className="type-h1 break-words text-text-default">{assignment.title}</h1>
					{assignment.instructions && (
						<p className="text-type-body text-text-subtle">{assignment.instructions}</p>
					)}
					<div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-3">
						<div className="rounded-control bg-surface-subtle p-3.5">
							<p className="type-caption font-normal text-text-muted">Hạn nộp</p>
							<p className="mt-1 type-numeric text-sm font-semibold text-text-default">
								{assignment.dueAt ? formatLocalDateTime(assignment.dueAt) : 'Không giới hạn'}
							</p>
						</div>
						<div className="rounded-control bg-surface-subtle p-3.5">
							<p className="type-caption font-normal text-text-muted">Số lượt làm tối đa</p>
							<p className="mt-1 type-numeric text-sm font-semibold text-text-default">
								{assignment.maxAttempts ?? 'Không giới hạn'}
							</p>
						</div>
						<div className="col-span-2 rounded-control bg-surface-subtle p-3.5 sm:col-span-1">
							<p className="type-caption font-normal text-text-muted">Trạng thái</p>
							<p className="mt-1 text-sm font-semibold text-text-default">
								{isClosed ? 'Đã kết thúc' : 'Sẵn sàng làm bài'}
							</p>
						</div>
					</div>
					{!isClosed && (
						<div className="flex justify-end pt-2">
							<Button asChild variant="primary" size="lg">
								<Link to={APP_ROUTES.takeAssignment(assignment.id)}>
									<Play className="size-4" aria-hidden="true" />
									<span>Bắt đầu làm bài</span>
								</Link>
							</Button>
						</div>
					)}
				</Card>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			<PageHeader
				title={assignment.title}
				description={assignment.instructions ?? undefined}
				breadcrumbs={[
					{ label: 'Bài tập', to: APP_ROUTES.assignments },
					{ label: assignment.title },
				]}
				actions={
					isTeacher ? (
						<>
							<Button
								variant="secondary"
								onClick={() => {
									const op = isClosed ? actions.reopen : actions.close;
									op.mutate(undefined, {
										onSuccess: () => toast.success(isClosed ? 'Đã mở lại bài tập' : 'Đã đóng bài tập'),
									});
								}}
							>
								{isClosed ? <Unlock className="size-4" /> : <Lock className="size-4" />}
								<span>{isClosed ? 'Mở lại' : 'Đóng bài'}</span>
							</Button>
							<Button variant="danger" onClick={() => setConfirmDelete(true)}>
								<Trash2 className="size-4" aria-hidden="true" />
								<span>Xóa bài tập</span>
							</Button>
						</>
					) : !isClosed ? (
						<Button asChild variant="primary">
							<Link to={APP_ROUTES.takeAssignment(assignment.id)}>
								<Play className="size-4" aria-hidden="true" />
								<span>Làm bài ngay</span>
							</Link>
						</Button>
					) : undefined
				}
			/>

			<Card className="flex flex-wrap items-center gap-6 p-5">
				<div>
					<p className="type-caption text-text-muted">Chế độ</p>
					<StatusBadge label={getEnumLabel(ASSIGNMENT_MODE_LABELS, assignment.mode, 'Luyện tập')} tone="info" />
				</div>
				<div>
					<p className="type-caption text-text-muted">Trạng thái</p>
					<StatusBadge label={isClosed ? 'Đã đóng' : 'Đang mở'} tone={isClosed ? 'neutral' : 'success'} />
				</div>
				<div>
					<p className="type-caption text-text-muted">Hạn nộp</p>
					<p className="text-sm font-semibold text-text-default">
						{assignment.dueAt ? formatLocalDateTime(assignment.dueAt) : 'Không giới hạn'}
					</p>
				</div>
				<div>
					<p className="type-caption text-text-muted">Số lượt làm</p>
					<p className="type-numeric text-sm font-semibold text-text-default">
						{assignment.maxAttempts ?? 'Không giới hạn'}
					</p>
				</div>
			</Card>

			{isTeacher && (
				<section className="space-y-3">
					<h2 className="type-h2 text-text-default">Bài nộp của học sinh ({submissions.length})</h2>
					{submissions.length > 0 ? (
						<Card className="divide-y divide-border-subtle p-0 overflow-hidden">
							{submissions.map((sub) => (
								<div key={sub.studentId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
									<div className="min-w-0">
										<p className="truncate font-semibold text-sm text-text-default">
											{sub.displayName}
										</p>
										<p className="type-caption text-text-muted">
											{sub.lastSubmittedAt ? `Nộp lúc ${formatLocalDateTime(sub.lastSubmittedAt)}` : 'Chưa nộp bài'}
										</p>
									</div>
									<div className="flex items-center gap-3">
										{sub.bestResultId ? (
											<>
												<span className="type-numeric text-sm font-bold text-brand-strong">
													{sub.bestScore ?? 0}/{sub.maxScore ?? 0}
												</span>
												<Button asChild variant="secondary" size="sm">
													<Link to={`${APP_ROUTES.submission(assignment.id, sub.studentId)}?resultId=${sub.bestResultId}`}>
														Xem & nhận xét
													</Link>
												</Button>
											</>
										) : (
											<StatusBadge label="Chưa nộp" tone="neutral" />
										)}
									</div>
								</div>
							))}
						</Card>
					) : (
						<EmptyState
							variant="no-data"
							title="Chưa có học sinh nào nộp bài"
							description="Danh sách bài nộp sẽ cập nhật khi học sinh hoàn thành bài tập."
						/>
					)}
				</section>
			)}

			<ConfirmDialog
				open={confirmDelete}
				onOpenChange={setConfirmDelete}
				title="Xóa bài tập này?"
				description="Bài tập sẽ không còn hiển thị với học sinh trong lớp."
				confirmLabel="Xóa bài tập"
				destructive
				onConfirm={() => {
					actions.remove.mutate(undefined, {
						onSuccess: () => {
							toast.success('Đã xóa bài tập');
							navigate(APP_ROUTES.assignments, { replace: true });
						},
					});
				}}
			/>
		</div>
	);
}
