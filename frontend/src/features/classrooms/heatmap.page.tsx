import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { PageTopbar } from '@/layouts/app-shell';
import { cn } from '@/shared/lib/cn';
import { formatPercent } from '@/shared/lib/format';
import { Card, EmptyState, LoadError, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { useClassroomHeatmapQuery } from './classrooms.api';

export default function HeatmapPage() {
	const { classroomId } = useParams();
	const { data, isLoading, isError } = useClassroomHeatmapQuery(classroomId);

	if (isLoading) return <Skeleton className="h-64 w-full" />;
	if (isError || !data) {
		return <LoadError kind="not-found" title="Không tải được bản đồ nhiệt lớp học" />;
	}

	return (
		<div className="space-y-6">
			<PageTopbar
				items={[
					{ label: 'Lớp học', to: APP_ROUTES.classrooms },
					...(classroomId ? [{ label: data.classroomName ?? 'Chi tiết lớp', to: APP_ROUTES.classroom(classroomId) }] : []),
					{ label: 'Bản đồ nhiệt' },
				]}
			/>
			<nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1.5 text-xs text-text-muted md:hidden">
				<Link to={APP_ROUTES.classrooms} className="hover:text-brand-strong transition-colors">
					Lớp học
				</Link>
				{classroomId && (
					<>
						<span aria-hidden="true">›</span>
						<Link to={APP_ROUTES.classroom(classroomId)} className="hover:text-brand-strong transition-colors">
							{data.classroomName ?? 'Chi tiết lớp'}
						</Link>
					</>
				)}
				<span aria-hidden="true">›</span>
				<span className="truncate font-medium text-text-subtle">Bản đồ nhiệt</span>
			</nav>
			<PageHeader
				title="Độ thành thạo theo chủ đề"
				description={data.classroomName ? `Lớp ${data.classroomName}` : 'Theo dõi các chủ đề cần bổ trợ (<50%)'}
			/>

			{data.topics && data.topics.length > 0 ? (
				<div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
					{data.topics.map((topic) => {
						const weak = topic.averageMastery < 50;
						return (
							<Card key={topic.topicId} className="space-y-3 p-4">
								<div className="flex items-start justify-between gap-2">
									<p className="font-semibold text-sm text-text-default">{topic.topicName}</p>
									<StatusBadge
										label={weak ? 'Cần củng cố' : topic.averageMastery >= 80 ? 'Vững' : 'Khá'}
										tone={weak ? 'warning' : topic.averageMastery >= 80 ? 'success' : 'info'}
									/>
								</div>
								<div className="space-y-1.5">
									<div className="flex items-center justify-between text-xs">
										<span className="text-text-muted">{topic.attemptedStudents} học sinh đã luyện</span>
										<span className="type-numeric font-bold text-brand-strong">
											{formatPercent(topic.averageMastery)}
										</span>
									</div>
									<div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
										<div
											className={cn(
												'h-full rounded-full',
												weak ? 'bg-warning-default' : topic.averageMastery >= 80 ? 'bg-success-default' : 'bg-brand-default',
											)}
											style={{ width: `${Math.min(100, Math.max(0, topic.averageMastery))}%` }}
										/>
									</div>
								</div>
							</Card>
						);
					})}
				</div>
			) : (
				<EmptyState
					variant="no-data"
					title="Chưa có dữ liệu độ thành thạo"
					description="Bản đồ nhiệt sẽ xuất hiện sau khi học sinh hoàn thành bài tập của lớp."
				/>
			)}
		</div>
	);
}
