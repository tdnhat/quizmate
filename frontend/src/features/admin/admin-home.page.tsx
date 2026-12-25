import { BookOpen, FileBarChart2, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { ROLE_META, resolveAppRole } from '@/shared/constants/enums';
import { formatPercent } from '@/shared/lib/format';
import { Card, KpiCard, PageHeader, Skeleton } from '@/shared/ui';
import { useAdminDashboardQuery } from './admin.api';

/** 09.01–09.03: Admin KPI Dashboard wired directly to BE P0 `GET /api/analytics/admin/dashboard`. */
export default function AdminHomePage() {
	const { data: kpi, isLoading } = useAdminDashboardQuery(true);

	return (
		<div className="space-y-6">
			<PageHeader
				title="Tổng quan quản trị"
				description="Theo dõi bộ đề công khai, lượt làm bài, người dùng và chương trình học"
			/>

			{isLoading ? (
				<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
					{Array.from({ length: 4 }).map((_, i) => (
						<Skeleton key={i} className="h-24 w-full" />
					))}
				</div>
			) : (
				<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
					<KpiCard
						label="Bộ đề công khai"
						value={kpi?.publicQuizzesCount ?? 0}
						delta={kpi?.publicQuizzesWeeklyDelta ? `+${kpi.publicQuizzesWeeklyDelta} tuần này` : undefined}
						icon={<ShieldCheck className="size-4" />}
					/>
					<KpiCard
						label="Lượt làm 30 ngày"
						value={kpi?.attemptsLast30Days ?? 0}
						delta={formatPercent(kpi?.passRateLast30Days ?? 0, 1)}
						hint="Tỉ lệ đạt trung bình"
						icon={<FileBarChart2 className="size-4" />}
					/>
					<KpiCard
						label="Chủ đề chương trình"
						value={kpi?.curriculumTopicsCount ?? 0}
						icon={<BookOpen className="size-4" />}
					/>
					<KpiCard
						label="Chờ kiểm duyệt"
						value={kpi?.pendingApprovalCount ?? 0}
						hint={`${kpi?.reportedQuizzesCount ?? 0} báo cáo cần xử lý`}
						icon={<Users className="size-4" />}
					/>
				</div>
			)}

			<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
				<Card className="space-y-3 p-5">
					<h2 className="type-h3 text-text-default">Người dùng theo vai trò</h2>
					<div className="grid grid-cols-2 gap-3">
						{Object.entries(kpi?.activeUsersByRole ?? {}).map(([roleKey, count]) => (
							<div key={roleKey} className="rounded-control border border-border-subtle bg-surface-subtle/60 p-3">
								<p className="type-caption text-text-muted">{ROLE_META[resolveAppRole(roleKey)].label}</p>
								<p className="type-numeric text-xl font-bold text-brand-strong">{count}</p>
							</div>
						))}
					</div>
				</Card>

				<Card className="space-y-3 p-5">
					<h2 className="type-h3 text-text-default">Lối tắt quản trị</h2>
					<div className="grid grid-cols-1 gap-2">
						<Link
							to={APP_ROUTES.adminQuizzes}
							className="flex min-h-[44px] items-center justify-between rounded-control border border-border-subtle px-4 text-sm font-medium text-text-default hover:border-brand-default hover:bg-brand-subtle/30"
						>
							<span>Quản trị & kiểm duyệt bộ đề</span>
							<span className="type-numeric text-xs text-brand-strong">{kpi?.pendingApprovalCount ?? 0}</span>
						</Link>
						<Link
							to={APP_ROUTES.adminResults}
							className="flex min-h-[44px] items-center justify-between rounded-control border border-border-subtle px-4 text-sm font-medium text-text-default hover:border-brand-default hover:bg-brand-subtle/30"
						>
							<span>Tra cứu kết quả học sinh</span>
							<span className="type-numeric text-xs text-brand-strong">{kpi?.attemptsLast30Days ?? 0}</span>
						</Link>
						<Link
							to={APP_ROUTES.adminCurriculum}
							className="flex min-h-[44px] items-center justify-between rounded-control border border-border-subtle px-4 text-sm font-medium text-text-default hover:border-brand-default hover:bg-brand-subtle/30"
						>
							<span>Cây chương trình học 4 cấp</span>
							<span className="type-numeric text-xs text-brand-strong">{kpi?.curriculumTopicsCount ?? 0}</span>
						</Link>
					</div>
				</Card>
			</div>
		</div>
	);
}
