import * as React from 'react';
import { CalendarClock, CheckCheck, Flame, Sparkles, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatLocalDate, formatPercent, formatWeeklyDigestSchedule } from '@/shared/lib/format';
import { Button, Card, EmptyState, KpiCard, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import {
	useChildDashboardQuery,
	useLinkedChildrenQuery,
	useMarkDigestReadMutation,
	useWeeklyDigestsQuery,
} from './personal.api';

/**
 * 05.13–05.15: Parent Dashboard & Weekly Digests.
 * Strictly formats schedule in `Asia/Ho_Chi_Minh` (`08:00 sáng Thứ 2`), never UTC.
 * Never displays private student AI Tutor chats.
 */
export default function ParentHomePage() {
	const { data: children = [], isLoading: childrenLoading } = useLinkedChildrenQuery(true);
	const [selectedStudentId, setSelectedStudentId] = React.useState<number | null>(null);

	React.useEffect(() => {
		if (!selectedStudentId && children[0]) {
			setSelectedStudentId(children[0].studentId);
		}
	}, [children, selectedStudentId]);

	const { data: childDashboard, isLoading: dashboardLoading } = useChildDashboardQuery(selectedStudentId);
	const { data: digests, isLoading: digestsLoading } = useWeeklyDigestsQuery(true);
	const markRead = useMarkDigestReadMutation();

	return (
		<div className="space-y-6">
			<PageHeader
				title="Tổng quan phụ huynh"
				description={`Báo cáo tuần được gửi định kỳ vào ${formatWeeklyDigestSchedule()}`}
				actions={
					<Button asChild variant="secondary">
						<Link to={APP_ROUTES.family}>Quản lý liên kết</Link>
					</Button>
				}
			/>

			{childrenLoading ? (
				<Skeleton className="h-32 w-full" />
			) : children.length === 0 ? (
				<EmptyState
					variant="no-data"
					title="Chưa có tài khoản con nào được liên kết"
					description="Tạo mã mời liên kết hoặc tạo tài khoản con để theo dõi tiến độ học tập hàng tuần."
					action={
						<Button asChild variant="primary">
							<Link to={APP_ROUTES.family}>Mở trang Gia đình</Link>
						</Button>
					}
				/>
			) : (
				<>
					{/* Child Selector */}
					<div className="flex gap-2 overflow-x-auto pb-1">
						{children.map((child) => (
							<button
								key={child.studentId}
								type="button"
								onClick={() => setSelectedStudentId(child.studentId)}
								className={cn(
									'min-h-[42px] shrink-0 rounded-full border px-4 text-sm font-medium transition-colors cursor-pointer',
									selectedStudentId === child.studentId
										? 'border-brand-default bg-brand-subtle text-on-brand-subtle font-semibold'
										: 'border-border-control bg-surface-default text-text-subtle hover:bg-surface-subtle',
								)}
							>
								{child.displayName}
							</button>
						))}
					</div>

					{/* Child KPI Strip */}
					{dashboardLoading ? (
						<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
							<Skeleton className="h-24 w-full" />
							<Skeleton className="h-24 w-full" />
							<Skeleton className="h-24 w-full" />
							<Skeleton className="h-24 w-full" />
						</div>
					) : childDashboard ? (
						<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
							<KpiCard
								label="Lượt làm tuần này"
								value={childDashboard.completedThisWeek ?? 0}
								icon={<Sparkles className="size-4" />}
							/>
							<KpiCard
								label="Tổng lượt làm"
								value={childDashboard.totalAttempts ?? 0}
								icon={<Trophy className="size-4" />}
							/>
							<KpiCard
								label="Điểm trung bình"
								value={formatPercent(childDashboard.averageScore ?? 0)}
							/>
							<KpiCard
								label="Chuỗi ngày học"
								value={childDashboard.streakDays ?? 0}
								icon={<Flame className="size-4" />}
							/>
						</div>
					) : null}
				</>
			)}

			{/* Weekly Digests */}
			<section className="space-y-3">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2 className="type-h2 text-text-default">Báo cáo tuần</h2>
					<span className="inline-flex items-center gap-1.5 type-caption text-text-muted">
						<CalendarClock className="size-3.5" aria-hidden="true" />
						Lịch gửi: {formatWeeklyDigestSchedule()}
					</span>
				</div>
				{digestsLoading ? (
					<Skeleton className="h-36 w-full" />
				) : digests && digests.items.length > 0 ? (
					<div className="space-y-3">
						{digests.items.map((digest) => (
							<Card key={digest.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
								<div className="min-w-0 space-y-1">
									<div className="flex flex-wrap items-center gap-2">
										<p className="font-semibold text-sm text-text-default">
											{digest.studentDisplayName ? `${digest.studentDisplayName} · ` : ''}
											Tuần {formatLocalDate(digest.weekStartUtc)} – {formatLocalDate(digest.weekEndUtc)}
										</p>
										<StatusBadge
											label={digest.isRead ? 'Đã xem' : 'Mới'}
											tone={digest.isRead ? 'neutral' : 'info'}
										/>
									</div>
									{digest.summary && <p className="text-sm text-text-subtle">{digest.summary}</p>}
								</div>
								{!digest.isRead && (
									<Button
										variant="secondary"
										size="sm"
										onClick={() => markRead.mutate(digest.id)}
										isLoading={markRead.isPending}
									>
										<CheckCheck className="size-4" aria-hidden="true" />
										<span>Đánh dấu đã xem</span>
									</Button>
								)}
							</Card>
						))}
					</div>
				) : (
					<EmptyState
						variant="no-data"
						title="Chưa có báo cáo tuần nào"
						description={`Báo cáo tổng kết đầu tiên sẽ được gửi vào ${formatWeeklyDigestSchedule()}.`}
					/>
				)}
			</section>
		</div>
	);
}
