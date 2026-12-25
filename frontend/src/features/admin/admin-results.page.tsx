import * as React from 'react';
import { Download } from 'lucide-react';
import { useResultDetailQuery } from '@/features/learning/learning.api';
import { ATTEMPT_SOURCE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { formatLocalDateTime } from '@/shared/lib/format';
import {
	Button,
	Card,
	DataTable,
	Dialog,
	EmptyState,
	ListToolbar,
	PageHeader,
	Select,
	SheetContent,
	Skeleton,
	StatusBadge,
	type ColumnDef,
} from '@/shared/ui';
import { useAdminResultsQuery, type AdminResultSummaryItem } from './admin.api';

/** 09.07–09.12: Admin results table + 560px Detail Drawer ("Câu trả lời của [Tên học sinh]"). */
export default function AdminResultsPage() {
	const [search, setSearch] = React.useState('');
	const [source, setSource] = React.useState('');
	const [isPassed, setIsPassed] = React.useState('');
	const [selectedResultId, setSelectedResultId] = React.useState<number | null>(null);

	const { data, isLoading } = useAdminResultsQuery({ search, source, isPassed });
	const { data: detail, isLoading: detailLoading } = useResultDetailQuery(
		selectedResultId ? String(selectedResultId) : undefined,
	);

	const columns: ColumnDef<AdminResultSummaryItem>[] = [
		{
			key: 'student',
			header: 'Học sinh',
			cell: (row) => <span className="font-semibold text-text-default">{row.studentDisplayName ?? 'Học sinh'}</span>,
		},
		{
			key: 'quiz',
			header: 'Bộ đề',
			cell: (row) => <span className="text-sm text-text-default">{row.quizTitle}</span>,
		},
		{
			key: 'source',
			header: 'Nguồn làm bài',
			cell: (row) => <span className="text-xs text-text-subtle">{getEnumLabel(ATTEMPT_SOURCE_LABELS, row.source)}</span>,
		},
		{
			key: 'score',
			header: 'Điểm',
			align: 'right',
			cell: (row) => (
				<span className="type-numeric font-bold text-brand-strong">
					{row.score}/{row.maxScore}
				</span>
			),
		},
		{
			key: 'status',
			header: 'Kết quả',
			cell: (row) => (
				<StatusBadge label={row.isPassed ? 'Đạt' : 'Chưa đạt'} tone={row.isPassed ? 'success' : 'danger'} />
			),
		},
		{
			key: 'action',
			header: 'Chi tiết',
			align: 'right',
			cell: (row) => (
				<Button variant="ghost" size="sm" onClick={() => setSelectedResultId(row.id)}>
					Xem bài làm
				</Button>
			),
		},
	];

	const handleExport = () => {
		const rows = data?.items ?? [];
		const header = ['Hoc sinh', 'Bo de', 'Nguon', 'Diem', 'Toi da', 'Dat', 'Thoi gian'];
		const body = rows.map((r) => [
			r.studentDisplayName ?? '',
			r.quizTitle,
			getEnumLabel(ATTEMPT_SOURCE_LABELS, r.source),
			r.score,
			r.maxScore,
			r.isPassed ? 'Dat' : 'Chua dat',
			formatLocalDateTime(r.attemptedAt),
		]);
		const csv = [header, ...body].map((l) => l.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(',')).join('\n');
		const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = 'ket-qua-toan-he-thong.csv';
		a.click();
		URL.revokeObjectURL(url);
	};

	return (
		<div className="space-y-5">
			<PageHeader
				title="Quản trị kết quả"
				description="Tra cứu kết quả làm bài theo nguồn thi và trạng thái đạt"
				actions={
					<Button variant="secondary" onClick={handleExport} disabled={!data?.items.length}>
						<Download className="size-4" aria-hidden="true" />
						<span>Xuất báo cáo</span>
					</Button>
				}
			/>

			<ListToolbar
				search={search}
				onSearchChange={setSearch}
				searchPlaceholder="Tìm tên học sinh hoặc bộ đề..."
				rightSlot={
					<div className="flex flex-wrap gap-2">
						<Select aria-label="Nguồn làm bài" value={source} onChange={(e) => setSource(e.target.value)} className="w-44">
							<option value="">Tất cả nguồn</option>
							<option value="Solo">Tự luyện</option>
							<option value="Assignment">Bài tập lớp</option>
							<option value="SmartPractice">Luyện thông minh</option>
							<option value="Retry">Luyện lại câu sai</option>
						</Select>
						<Select aria-label="Trạng thái đạt" value={isPassed} onChange={(e) => setIsPassed(e.target.value)} className="w-36">
							<option value="">Tất cả</option>
							<option value="true">Đạt</option>
							<option value="false">Chưa đạt</option>
						</Select>
					</div>
				}
			/>

			{isLoading ? (
				<Skeleton className="h-64 w-full" />
			) : data && data.items.length > 0 ? (
				<DataTable
					rows={data.items}
					columns={columns}
					getRowKey={(row) => row.id}
					renderMobileCard={(row) => (
						<div className="flex items-center justify-between gap-3">
							<div className="min-w-0">
								<p className="truncate font-semibold text-sm text-text-default">{row.studentDisplayName ?? 'Học sinh'}</p>
								<p className="truncate type-caption text-text-muted">{row.quizTitle}</p>
							</div>
							<Button variant="ghost" size="sm" onClick={() => setSelectedResultId(row.id)}>
								{row.score}/{row.maxScore}
							</Button>
						</div>
					)}
				/>
			) : (
				<EmptyState
					variant="no-results"
					title="Không có kết quả phù hợp"
					description="Thử điều chỉnh bộ lọc hoặc từ khóa tìm kiếm."
				/>
			)}

			<Dialog open={Boolean(selectedResultId)} onOpenChange={(open) => !open && setSelectedResultId(null)}>
				<SheetContent
					side="right"
					title={
						detail
							? `Câu trả lời của ${detail.studentDisplayName ?? 'học sinh'}`
							: 'Chi tiết bài làm'
					}
					description={detail ? `${detail.quiz.title} · ${formatLocalDateTime(detail.attemptedAt)}` : undefined}
					className="max-w-[560px]"
				>
					{detailLoading ? (
						<Skeleton className="h-48 w-full" />
					) : detail ? (
						<div className="space-y-3">
							<Card variant="subtle" className="flex items-center justify-between p-3.5">
								<span className="text-sm font-medium text-text-default">Tổng điểm</span>
								<span className="type-numeric text-lg font-bold text-brand-strong">
									{detail.score}/{detail.maxScore}
								</span>
							</Card>
							{detail.quiz.questions.map((q, idx) => {
								const ans = detail.resultAnswers.find((a) => a.questionId === q.id);
								return (
									<Card key={q.id} className="space-y-1.5 p-3.5">
										<div className="flex items-center justify-between gap-2">
											<span className="type-numeric text-xs font-bold text-brand-strong">Câu {idx + 1}</span>
											<StatusBadge
												label={!ans ? 'Bỏ trống' : ans.isCorrect ? 'Đúng' : 'Sai'}
												tone={!ans ? 'neutral' : ans.isCorrect ? 'success' : 'danger'}
											/>
										</div>
										<p className="text-sm text-text-default">{q.text}</p>
									</Card>
								);
							})}
						</div>
					) : null}
				</SheetContent>
			</Dialog>
		</div>
	);
}
