import { ClipboardList } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { ASSIGNMENT_MODE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { formatLocalDateTime } from '@/shared/lib/format';
import { Card, EmptyState, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { useAssignmentsQuery } from './assignments.api';

export default function AssignmentsPage() {
	const { classroomId } = useParams();
	const { data, isLoading } = useAssignmentsQuery(classroomId);

	return (
		<div className="space-y-6">
			<PageHeader
				title={classroomId ? 'Bài tập theo lớp' : 'Bài tập'}
				description="Theo dõi hạn nộp và trạng thái bài tập lớp"
				breadcrumbs={
					classroomId
						? [
								{ label: 'Lớp học', to: APP_ROUTES.classrooms },
								{ label: 'Chi tiết lớp', to: APP_ROUTES.classroom(classroomId) },
								{ label: 'Bài tập' },
							]
						: undefined
				}
			/>

			{isLoading ? (
				<div className="space-y-3">
					<Skeleton className="h-24 w-full" />
					<Skeleton className="h-24 w-full" />
				</div>
			) : data && data.items.length > 0 ? (
				<div className="space-y-3">
					{data.items.map((item) => (
						<Link key={item.id} to={APP_ROUTES.assignment(item.id)} className="block">
							<Card variant="interactive" className="flex flex-wrap items-center justify-between gap-3 p-4">
								<div className="flex items-start gap-3 min-w-0">
									<div className="flex size-10 shrink-0 items-center justify-center rounded-control bg-brand-subtle text-brand-strong">
										<ClipboardList className="size-5" aria-hidden="true" />
									</div>
									<div className="min-w-0">
										<p className="truncate font-semibold text-text-default">{item.title}</p>
										<p className="type-caption text-text-muted">
											{item.classroomName ? `${item.classroomName} · ` : ''}
											Hạn nộp: {item.dueAt ? formatLocalDateTime(item.dueAt) : 'Không giới hạn'}
										</p>
									</div>
								</div>
								<div className="flex items-center gap-2">
									<StatusBadge label={getEnumLabel(ASSIGNMENT_MODE_LABELS, item.mode, 'Luyện tập')} tone="info" />
									<StatusBadge
										label={item.status === 'Closed' ? 'Đã đóng' : 'Đang mở'}
										tone={item.status === 'Closed' ? 'neutral' : 'success'}
									/>
								</div>
							</Card>
						</Link>
					))}
				</div>
			) : (
				<EmptyState
					variant="no-data"
					title="Chưa có bài tập nào"
					description="Bài tập mới giao trong lớp học sẽ hiển thị tại đây."
				/>
			)}
		</div>
	);
}
