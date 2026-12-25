import * as React from 'react';
import { ChevronRight, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { isApiError } from '@/shared/api/api-error';
import { cn } from '@/shared/lib/cn';
import { IconButton, Card, ConfirmDialog, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import {
	useCurriculumsQuery,
	useDeleteCurriculumItemMutation,
	useGradesByCurriculumQuery,
	useSubjectsByGradeQuery,
	useTopicsBySubjectAdminQuery,
} from './admin.api';

/** 09.13–09.15: 4-level curriculum hierarchy with safe 409 deletion guidance. */
export default function AdminCurriculumPage() {
	const [curriculumId, setCurriculumId] = React.useState<number | null>(null);
	const [gradeId, setGradeId] = React.useState<number | null>(null);
	const [subjectId, setSubjectId] = React.useState<number | null>(null);
	const [deleteTarget, setDeleteTarget] = React.useState<{
		entity: 'curriculums' | 'grades' | 'subjects' | 'topics';
		id: number;
		name: string;
	} | null>(null);
	const [deleteError, setDeleteError] = React.useState<string | null>(null);

	const { data: curriculums, isLoading } = useCurriculumsQuery();
	const { data: grades = [] } = useGradesByCurriculumQuery(curriculumId);
	const { data: subjects = [] } = useSubjectsByGradeQuery(gradeId);
	const { data: topics = [] } = useTopicsBySubjectAdminQuery(subjectId);
	const deleteMutation = useDeleteCurriculumItemMutation();

	const handleConfirmDelete = () => {
		if (!deleteTarget) return;
		setDeleteError(null);
		deleteMutation.mutate(
			{ entity: deleteTarget.entity, id: deleteTarget.id },
			{
				onSuccess: () => {
					toast.success(`Đã xóa ${deleteTarget.name}`);
					setDeleteTarget(null);
				},
				onError: (err) => {
					if (isApiError(err) && err.status === 409) {
						setDeleteError(
							'Mục này vẫn còn phần tử con trực thuộc. Hãy ẩn hoặc chuyển các chủ đề con trước khi xóa để bảo toàn lịch sử học tập.',
						);
					} else {
						setDeleteError(isApiError(err) ? err.message : 'Không thể xóa mục này.');
					}
				},
			},
		);
	};

	return (
		<div className="space-y-6">
			<PageHeader
				title="Chương trình học"
				description="Quản lý cây 4 cấp: Chương trình › Khối lớp › Môn học › Chủ đề"
			/>

			{isLoading ? (
				<Skeleton className="h-72 w-full" />
			) : (
				<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
					{/* Level 1 */}
					<Card className="space-y-2 p-3">
						<p className="px-2 text-xs font-semibold text-text-muted">1. Chương trình</p>
						{(curriculums ?? []).map((item) => (
							<div
								key={item.id}
								className={cn(
									'flex items-center justify-between gap-2 rounded-control px-2.5 py-0.5 text-sm',
									curriculumId === item.id ? 'bg-brand-subtle text-on-brand-subtle font-semibold' : 'hover:bg-surface-subtle',
								)}
							>
								<button
									type="button"
									onClick={() => {
										setCurriculumId(item.id);
										setGradeId(null);
										setSubjectId(null);
									}}
									className="flex flex-1 items-center justify-between text-left cursor-pointer"
								>
									<span className="truncate">{item.name}</span>
									<ChevronRight className="size-4 shrink-0" />
								</button>
								<IconButton
									type="button"
									label={`Xóa ${item.name}`}
									onClick={() => setDeleteTarget({ entity: 'curriculums', id: item.id, name: item.name })}
									variant="danger"
									className="text-text-muted hover:text-danger-foreground"
								>
									<Trash2 className="size-3.5" />
								</IconButton>
							</div>
						))}
					</Card>

					{/* Level 2 */}
					<Card className="space-y-2 p-3">
						<p className="px-2 text-xs font-semibold text-text-muted">2. Khối lớp</p>
						{grades.length === 0 ? (
							<p className="px-2 py-4 text-xs text-text-muted">{curriculumId ? 'Chưa có khối lớp' : 'Chọn chương trình học'}</p>
						) : (
							grades.map((item) => (
								<div
									key={item.id}
									className={cn(
										'flex items-center justify-between gap-2 rounded-control px-2.5 py-0.5 text-sm',
										gradeId === item.id ? 'bg-brand-subtle text-on-brand-subtle font-semibold' : 'hover:bg-surface-subtle',
									)}
								>
									<button
										type="button"
										onClick={() => {
											setGradeId(item.id);
											setSubjectId(null);
										}}
										className="flex flex-1 items-center justify-between text-left cursor-pointer"
									>
										<span className="truncate">{item.name}</span>
										<ChevronRight className="size-4 shrink-0" />
									</button>
									<IconButton
										type="button"
										label={`Xóa ${item.name}`}
										onClick={() => setDeleteTarget({ entity: 'grades', id: item.id, name: item.name })}
										variant="danger"
										className="text-text-muted hover:text-danger-foreground"
									>
										<Trash2 className="size-3.5" />
									</IconButton>
								</div>
							))
						)}
					</Card>

					{/* Level 3 */}
					<Card className="space-y-2 p-3">
						<p className="px-2 text-xs font-semibold text-text-muted">3. Môn học</p>
						{subjects.length === 0 ? (
							<p className="px-2 py-4 text-xs text-text-muted">{gradeId ? 'Chưa có môn học' : 'Chọn khối lớp'}</p>
						) : (
							subjects.map((item) => (
								<div
									key={item.id}
									className={cn(
										'flex items-center justify-between gap-2 rounded-control px-2.5 py-0.5 text-sm',
										subjectId === item.id ? 'bg-brand-subtle text-on-brand-subtle font-semibold' : 'hover:bg-surface-subtle',
									)}
								>
									<button
										type="button"
										onClick={() => setSubjectId(item.id)}
										className="flex flex-1 items-center justify-between text-left cursor-pointer"
									>
										<span className="truncate">{item.name}</span>
										<ChevronRight className="size-4 shrink-0" />
									</button>
									<IconButton
										type="button"
										label={`Xóa ${item.name}`}
										onClick={() => setDeleteTarget({ entity: 'subjects', id: item.id, name: item.name })}
										variant="danger"
										className="text-text-muted hover:text-danger-foreground"
									>
										<Trash2 className="size-3.5" />
									</IconButton>
								</div>
							))
						)}
					</Card>

					{/* Level 4 */}
					<Card className="space-y-2 p-3">
						<p className="px-2 text-xs font-semibold text-text-muted">4. Chủ đề</p>
						{topics.length === 0 ? (
							<p className="px-2 py-4 text-xs text-text-muted">{subjectId ? 'Chưa có chủ đề' : 'Chọn môn học'}</p>
						) : (
							topics.map((item) => (
								<div key={item.id} className="flex items-center justify-between gap-2 rounded-control px-2.5 py-0.5 text-sm hover:bg-surface-subtle">
									<span className="truncate">{item.name}</span>
									<div className="flex items-center gap-1.5">
										<StatusBadge label={item.isActive ? 'Bật' : 'Ẩn'} tone={item.isActive ? 'success' : 'neutral'} />
										<IconButton
											type="button"
											label={`Xóa ${item.name}`}
											onClick={() => setDeleteTarget({ entity: 'topics', id: item.id, name: item.name })}
											variant="danger"
											className="text-text-muted hover:text-danger-foreground"
										>
											<Trash2 className="size-3.5" />
										</IconButton>
									</div>
								</div>
							))
						)}
					</Card>
				</div>
			)}

			<ConfirmDialog
				open={Boolean(deleteTarget)}
				onOpenChange={(open) => {
					if (!open) {
						setDeleteTarget(null);
						setDeleteError(null);
					}
				}}
				title={`Xóa "${deleteTarget?.name ?? ''}"?`}
				description="Nếu mục này còn dữ liệu con hoặc lịch sử học tập, hệ thống sẽ từ chối xóa."
				confirmLabel="Xóa"
				destructive
				isLoading={deleteMutation.isPending}
				errorMessage={deleteError ?? undefined}
				onConfirm={handleConfirmDelete}
			/>
		</div>
	);
}
