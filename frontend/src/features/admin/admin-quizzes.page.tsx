import * as React from 'react';
import { Archive, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { QUIZ_STATUS_META, getEnumMeta } from '@/shared/constants/enums';
import { formatLocalDateTime } from '@/shared/lib/format';
import {
	Button,
	ConfirmDialog,
	DataTable,
	EmptyState,
	ListToolbar,
	PageHeader,
	Skeleton,
	StatusBadge,
	type ColumnDef,
} from '@/shared/ui';
import type { QuizSummaryItem } from '@/features/discover/discover.types';
import { useAdminQuizModerationMutation, useAdminQuizzesQuery } from './admin.api';

export default function AdminQuizzesPage() {
	const [search, setSearch] = React.useState('');
	const [target, setTarget] = React.useState<{ id: number; title: string; archived: boolean } | null>(null);
	const { data, isLoading } = useAdminQuizzesQuery(search);
	const moderation = useAdminQuizModerationMutation();

	const columns: ColumnDef<QuizSummaryItem>[] = [
		{
			key: 'title',
			header: 'Bộ đề',
			cell: (row) => (
				<div>
					<p className="font-semibold text-text-default">{row.title}</p>
					<p className="type-caption text-text-muted">{row.subjectName} · {row.owner?.displayName ?? '—'}</p>
				</div>
			),
		},
		{
			key: 'questions',
			header: 'Số câu',
			align: 'right',
			cell: (row) => <span className="type-numeric font-medium">{row.questionCount}</span>,
		},
		{
			key: 'updated',
			header: 'Cập nhật',
			cell: (row) => <span className="text-xs text-text-muted">{formatLocalDateTime(row.updatedAt ?? row.createdAt)}</span>,
		},
		{
			key: 'status',
			header: 'Trạng thái',
			cell: (row) => {
				const meta = getEnumMeta(QUIZ_STATUS_META, row.status);
				return <StatusBadge label={meta.label} tone={meta.tone} />;
			},
		},
		{
			key: 'action',
			header: 'Thao tác',
			align: 'right',
			cell: (row) => {
				const archived = row.status === 'Archived';
				return (
					<Button
						variant="secondary"
						size="sm"
						onClick={() => setTarget({ id: row.id, title: row.title, archived })}
					>
						{archived ? <RotateCcw className="size-4" /> : <Archive className="size-4" />}
						<span>{archived ? 'Khôi phục' : 'Ẩn / Lưu trữ'}</span>
					</Button>
				);
			},
		},
	];

	return (
		<div className="space-y-5">
			<PageHeader
				title="Quản trị bộ đề"
				description="Rà soát, ẩn hoặc khôi phục bộ đề trên toàn nền tảng"
			/>
			<ListToolbar
				search={search}
				onSearchChange={setSearch}
				searchPlaceholder="Tìm theo tiêu đề bộ đề..."
			/>

			{isLoading ? (
				<Skeleton className="h-64 w-full" />
			) : data && data.items.length > 0 ? (
				<DataTable
					rows={data.items}
					columns={columns}
					getRowKey={(row) => row.id}
					renderMobileCard={(row) => {
						const meta = getEnumMeta(QUIZ_STATUS_META, row.status);
						return (
							<div className="space-y-2">
								<div className="flex items-start justify-between gap-2">
									<p className="font-semibold text-sm text-text-default">{row.title}</p>
									<StatusBadge label={meta.label} tone={meta.tone} />
								</div>
								<p className="type-caption text-text-muted">{row.subjectName} · {row.questionCount} câu</p>
							</div>
						);
					}}
				/>
			) : (
				<EmptyState
					variant={search ? 'no-results' : 'no-data'}
					title="Không tìm thấy bộ đề"
					description="Thử đổi từ khóa tìm kiếm."
				/>
			)}

			<ConfirmDialog
				open={Boolean(target)}
				onOpenChange={(open) => !open && setTarget(null)}
				title={target?.archived ? 'Khôi phục bộ đề?' : 'Lưu trữ bộ đề?'}
				description={
					target
						? target.archived
							? `Bộ đề "${target.title}" sẽ hiển thị trở lại.`
							: `Bộ đề "${target.title}" sẽ bị ẩn khỏi danh sách công khai.`
						: ''
				}
				confirmLabel={target?.archived ? 'Khôi phục' : 'Xác nhận lưu trữ'}
				destructive={!target?.archived}
				onConfirm={() => {
					if (!target) return;
					const op = target.archived ? moderation.reactivate : moderation.archive;
					op.mutate(target.id, {
						onSuccess: () => {
							toast.success(target.archived ? 'Đã khôi phục bộ đề' : 'Đã lưu trữ bộ đề');
							setTarget(null);
						},
					});
				}}
			/>
		</div>
	);
}
