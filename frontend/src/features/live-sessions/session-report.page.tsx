import { Download, Trophy } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { formatPercent } from '@/shared/lib/format';
import { Button, Card, KpiCard, LoadError, PageHeader, Skeleton } from '@/shared/ui';
import { useLiveSessionReportQuery } from './live.api';

/** 07.16–07.18: Live session report with Podium 1-2-3, accuracy, hardest question & CSV export. */
export default function SessionReportPage() {
	const { sessionId } = useParams();
	const { data: report, isLoading, isError } = useLiveSessionReportQuery(sessionId);

	if (isLoading) return <Skeleton className="h-64 w-full" />;
	if (isError || !report) {
		return <LoadError kind="not-found" title="Không tìm thấy báo cáo phiên Live" />;
	}

	const handleExport = () => {
		const header = ['Hang', 'Nguoi tham gia', 'Diem'];
		const body = report.leaderboard.map((row) => [row.rank, row.displayName, row.score]);
		const csv = [header, ...body].map((l) => l.join(',')).join('\n');
		const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `bao-cao-live-${report.sessionId}.csv`;
		a.click();
		URL.revokeObjectURL(url);
	};

	return (
		<div className="space-y-6">
			<PageHeader
				title={`Báo cáo phiên Live: ${report.quizTitle}`}
				breadcrumbs={[
					{ label: 'Phòng thi Live', to: APP_ROUTES.hostPicker },
					{ label: 'Báo cáo' },
				]}
				actions={
					<>
						<Button variant="secondary" onClick={handleExport}>
							<Download className="size-4" aria-hidden="true" />
							<span>Xuất báo cáo</span>
						</Button>
						<Button asChild variant="primary">
							<Link to={APP_ROUTES.hostPicker}>Mở phòng mới</Link>
						</Button>
					</>
				}
			/>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<KpiCard label="Người tham gia" value={report.participantCount} />
				<KpiCard label="Độ chính xác trung bình" value={formatPercent(report.accuracyPercent ?? 0)} />
				<KpiCard label="Xếp hạng" value={`Top ${report.leaderboard.length}`} icon={<Trophy className="size-4" />} />
			</div>

			{report.hardestQuestionText && (
				<Card className="space-y-1 border-warning-default/35 p-5">
					<p className="text-xs font-semibold text-warning-default">Câu sai nhiều nhất</p>
					<p className="text-sm font-medium text-text-default">{report.hardestQuestionText}</p>
				</Card>
			)}

			<Card className="divide-y divide-border-subtle p-0 overflow-hidden">
				{report.leaderboard.map((row) => (
					<div key={`${row.rank}-${row.displayName}`} className="flex items-center justify-between px-4 py-3">
						<div className="flex items-center gap-3">
							<span className="flex size-8 items-center justify-center rounded-full bg-brand-subtle type-numeric text-xs font-bold text-on-brand-subtle">
								{row.rank}
							</span>
							<span className="font-semibold text-sm text-text-default">{row.displayName}</span>
						</div>
						<span className="type-numeric font-bold text-brand-strong">{row.score} điểm</span>
					</div>
				))}
			</Card>
		</div>
	);
}
