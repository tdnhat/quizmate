import { AlertTriangle, BookOpen, ClipboardList, PenSquare, Radio, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { PageTopbar } from '@/layouts/app-shell';
import { useSession } from '@/shared/auth/use-session';
import { formatJoinCode } from '@/shared/lib/format';
import { Alert, Button, Card, EmptyState, KpiCard, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { useTeacherDashboardQuery, useTeachingClassroomsQuery } from './classrooms.api';

/** 06.01–06.03: Teacher KPI Dashboard wired to BE P0 `GET /api/analytics/teacher/dashboard`. */
export default function TeacherHomePage() {
	const { user } = useSession();
	const { data: kpi, isLoading: kpiLoading } = useTeacherDashboardQuery(true);
	const { data: classrooms, isLoading: classesLoading } = useTeachingClassroomsQuery(true);

	const deltaLabel =
		kpi && kpi.weeklySubmissionsDeltaPercent !== 0
			? `${kpi.weeklySubmissionsDeltaPercent > 0 ? '+' : ''}${kpi.weeklySubmissionsDeltaPercent}%`
			: undefined;

	return (
		<div className="space-y-6">
			<PageTopbar items={[{ label: 'Tổng quan' }]} />
			<PageHeader
				title={`Chào ${user?.displayName ?? 'thầy/cô'}`}
				description="Tổng quan lớp học, bài tập đang mở và các chủ đề cần củng cố"
				actions={
					<>
						<Button asChild variant="secondary">
							<Link to={APP_ROUTES.hostPicker}>
								<Radio className="size-4" aria-hidden="true" />
								<span>Mở phòng Live</span>
							</Link>
						</Button>
						<Button asChild variant="primary">
							<Link to={APP_ROUTES.studio}>
								<PenSquare className="size-4" aria-hidden="true" />
								<span>Soạn bộ đề</span>
							</Link>
						</Button>
					</>
				}
			/>

			{kpi && kpi.pendingJoinRequestsCount > 0 && (
				<Alert
					tone="warning"
					title={`Có ${kpi.pendingJoinRequestsCount} học sinh đang chờ duyệt vào lớp`}
					action={
						<Button asChild variant="secondary" size="sm">
							<Link to={APP_ROUTES.classrooms}>Duyệt ngay</Link>
						</Button>
					}
				>
					Kiểm tra danh sách lớp học để xác nhận yêu cầu tham gia mới.
				</Alert>
			)}

			{kpiLoading ? (
				<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
					{Array.from({ length: 4 }).map((_, idx) => (
						<Skeleton key={idx} className="h-24 w-full" />
					))}
				</div>
			) : (
				<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
					<KpiCard
						label="Lớp đang dạy"
						value={kpi?.activeClassCount ?? 0}
						icon={<Users className="size-4" />}
					/>
					<KpiCard
						label="Tổng học sinh"
						value={kpi?.totalStudents ?? 0}
						icon={<BookOpen className="size-4" />}
					/>
					<KpiCard
						label="Bài nộp tuần này"
						value={kpi?.weeklySubmissions ?? 0}
						delta={deltaLabel}
						icon={<ClipboardList className="size-4" />}
					/>
					<KpiCard
						label="Bài tập đang mở"
						value={kpi?.openAssignmentCount ?? 0}
						hint={`${kpi?.weakTopicsCount ?? 0} chủ đề dưới 50% độ thành thạo`}
						icon={<AlertTriangle className="size-4" />}
					/>
				</div>
			)}

			<section className="space-y-3">
				<div className="flex items-center justify-between gap-2">
					<h2 className="type-h2 text-text-default">Lớp học của tôi</h2>
					<Link to={APP_ROUTES.classrooms} className="text-sm font-semibold text-brand-strong hover:underline">
						Xem tất cả
					</Link>
				</div>
				{classesLoading ? (
					<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
						<Skeleton className="h-28 w-full" />
						<Skeleton className="h-28 w-full" />
						<Skeleton className="h-28 w-full" />
					</div>
				) : classrooms && classrooms.items.length > 0 ? (
					<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
						{classrooms.items.slice(0, 6).map((cls) => (
							<Link key={cls.id} to={APP_ROUTES.classroom(cls.id)}>
								<Card variant="interactive" className="flex h-full flex-col gap-2 p-5">
									<div className="flex items-start justify-between gap-2">
										<h3 className="type-h3 truncate text-text-default">{cls.name}</h3>
										<StatusBadge
											label={cls.isArchived ? 'Đã lưu trữ' : 'Đang hoạt động'}
											tone={cls.isArchived ? 'neutral' : 'success'}
										/>
									</div>
									<p className="type-caption text-text-muted">
										Mã tham gia:{' '}
										<span className="join-code-display font-bold text-brand-strong">
											{formatJoinCode(cls.joinCode)}
										</span>
									</p>
								</Card>
							</Link>
						))}
					</div>
				) : (
					<EmptyState
						variant="no-data"
						title="Chưa có lớp học nào"
						description="Tạo lớp học đầu tiên để mời học sinh và giao bài tập."
						action={
							<Button asChild variant="primary">
								<Link to={APP_ROUTES.classrooms}>Tạo lớp học</Link>
							</Button>
						}
					/>
				)}
			</section>
		</div>
	);
}
