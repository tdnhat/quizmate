import * as React from 'react';
import { Lock, Play, Trash2, Unlock } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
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

	return (
		<div className={activeRole === 'Student' ? 'space-y-6 rounded-md border border-border-subtle bg-surface-default p-5 sm:p-8' : 'space-y-6'}>
			{activeRole === 'Student' && assignment.classroomName && <StatusBadge tone="info" label={assignment.classroomName} />}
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

			<Card className={activeRole === 'Student' ? 'grid grid-cols-2 gap-4 bg-surface-subtle p-4 sm:grid-cols-4' : 'flex flex-wrap items-center gap-6 p-5'}>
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
