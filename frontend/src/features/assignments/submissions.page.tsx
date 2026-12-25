import * as React from 'react';
import { Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatLocalDateTime } from '@/shared/lib/format';
import { Button, DataTable, EmptyState, PageHeader, Skeleton, StatusBadge, type ColumnDef } from '@/shared/ui';
import { useManagedSubmissionsQuery, type ManagedSubmissionItem } from './assignments.api';

const FILTERS = [
	{ key: 'all', label: 'Tất cả' },
	{ key: 'submitted', label: 'Đã nộp' },
	{ key: 'missing', label: 'Chưa nộp' },
];

export default function SubmissionsPage() {
	const [filter, setFilter] = React.useState('all');
	const { data, isLoading } = useManagedSubmissionsQuery(filter);

	const rows = React.useMemo(() => {
		const items = data?.items ?? [];
		if (filter === 'submitted') return items.filter((item) => Boolean(item.attemptCount));
		if (filter === 'missing') return items.filter((item) => !item.attemptCount);
		return items;
	}, [data?.items, filter]);

	const columns: ColumnDef<ManagedSubmissionItem>[] = [
		{
			key: 'student',
			header: 'Học sinh',
			cell: (row) => <span className="font-semibold text-text-default">{row.displayName}</span>,
		},
		{
			key: 'assignment',
			header: 'Bài tập',
			cell: (row) => (
				<div>
					<p className="text-sm text-text-default">{row.title}</p>
					{row.classroomName && <p className="type-caption text-text-muted">{row.classroomName}</p>}
				</div>
			),
		},
		{
			key: 'score',
			header: 'Điểm',
			align: 'right',
			cell: (row) => (
				<span className="type-numeric font-bold text-brand-strong">
					{row.attemptCount ? `${row.bestScore ?? 0}/${row.maxScore ?? 0}` : '—'}
				</span>
			),
		},
		{
			key: 'status',
			header: 'Trạng thái',
			cell: (row) => (
				<StatusBadge
					label={row.attemptCount ? 'Đã nộp' : 'Chưa nộp'}
					tone={row.attemptCount ? 'success' : 'neutral'}
				/>
			),
		},
		{
			key: 'action',
			header: 'Thao tác',
			align: 'right',
			cell: (row) =>
				row.attemptCount ? (
					<Link
						to={APP_ROUTES.submission(row.assignmentId, row.studentId)}
						className="text-sm font-semibold text-brand-strong hover:underline"
					>
						Nhận xét
					</Link>
				) : (
					<span className="text-xs text-text-muted">—</span>
				),
		},
	];

	const handleExportCsv = () => {
		const header = ['Hoc sinh', 'Bai tap', 'Lop', 'Diem', 'Toi da', 'Thoi gian nop'];
		const body = rows.map((r) => [
			r.displayName,
			r.title,
			r.classroomName ?? '',
			r.bestScore ?? '',
			r.maxScore ?? '',
			r.lastSubmittedAt ? formatLocalDateTime(r.lastSubmittedAt) : 'Chua nop',
		]);
		const csv = [header, ...body].map((line) => line.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(',')).join('\n');
		const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = 'danh-sach-bai-nop.csv';
		a.click();
		URL.revokeObjectURL(url);
	};

	return (
		<div className="space-y-5">
			<PageHeader
				title="Danh sách bài nộp"
				description="Tổng hợp tình hình nộp bài và chấm nhận xét cho học sinh"
				actions={
					<Button variant="secondary" onClick={handleExportCsv} disabled={rows.length === 0}>
						<Download className="size-4" aria-hidden="true" />
						<span>Xuất báo cáo</span>
					</Button>
				}
			/>

			<div className="flex flex-wrap gap-2">
				{FILTERS.map((item) => (
					<button
						key={item.key}
						type="button"
						onClick={() => setFilter(item.key)}
						className={cn(
							'min-h-[38px] rounded-full border px-4 text-sm font-medium cursor-pointer',
							filter === item.key
								? 'border-brand-default bg-brand-subtle text-on-brand-subtle font-semibold'
								: 'border-border-control bg-surface-default text-text-subtle hover:bg-surface-subtle',
						)}
					>
						{item.label}
					</button>
				))}
			</div>

			{isLoading ? (
				<Skeleton className="h-64 w-full" />
			) : rows.length > 0 ? (
				<DataTable
					rows={rows}
					columns={columns}
					getRowKey={(row) => `${row.assignmentId}-${row.studentId}`}
					renderMobileCard={(row) => (
						<div className="flex items-center justify-between gap-3">
							<div className="min-w-0">
								<p className="truncate font-semibold text-sm text-text-default">{row.displayName}</p>
								<p className="truncate type-caption text-text-muted">{row.title}</p>
							</div>
							{row.attemptCount ? (
								<Link
									to={APP_ROUTES.submission(row.assignmentId, row.studentId)}
									className="type-numeric text-sm font-bold text-brand-strong hover:underline shrink-0"
								>
									{row.bestScore ?? 0}/{row.maxScore ?? 0}
								</Link>
							) : (
								<StatusBadge label="Chưa nộp" tone="neutral" />
							)}
						</div>
					)}
				/>
			) : (
				<EmptyState
					variant="no-data"
					title="Chưa có bài nộp phù hợp"
					description="Thử chuyển bộ lọc hoặc chờ học sinh nộp bài."
				/>
			)}
		</div>
	);
}
