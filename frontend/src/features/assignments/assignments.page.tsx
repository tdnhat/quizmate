import { useState } from 'react';
import { useSession } from '@/shared/auth/use-session';
import { useMyStudioQuizzesQuery } from '@/features/studio/studio.api';
import { ClipboardList } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { ASSIGNMENT_MODE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { formatLocalDateTime } from '@/shared/lib/format';
import { FilterChip, Alert, Button, Dialog, DialogContent, FieldWrapper, Input, Select, Card, EmptyState, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { useAssignmentsQuery, useCreateClassPractice } from './assignments.api';

function ClassPractice({ classroomId }: { classroomId: string }) {
	const [open, setOpen] = useState(false);
	const [quiz, setQuiz] = useState('');
	const [title, setTitle] = useState('');
	const navigate = useNavigate();
	const create = useCreateClassPractice(classroomId);
	const { data, isLoading, isError } = useMyStudioQuizzesQuery();
	const published = data?.items.filter((item) => item.publishedId && item.status !== 'Archived') ?? [];

	return (
		<>
			<Button onClick={() => { create.reset(); setOpen(true); }}>Giao bài luyện tập</Button>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent title="Giao bài luyện tập cho cả lớp">
					<form className="space-y-4" onSubmit={(event) => {
						event.preventDefault();
						if (!quiz || !title.trim() || create.isPending) return;
						create.mutate({ quizId: Number(quiz), title: title.trim() }, {
							onSuccess: (id) => navigate(APP_ROUTES.assignment(id)),
						});
					}}>
						{(isError || create.isError) && <Alert tone="danger">Chưa thể giao bài. Kiểm tra bộ đề và thử lại.</Alert>}
						<FieldWrapper id="practice-quiz" label="Bộ đề đã xuất bản" required>
							<Select id="practice-quiz" value={quiz} required onChange={(e) => {
								setQuiz(e.target.value);
								setTitle(published.find((item) => String(item.id) === e.target.value)?.title ?? '');
							}}>
								<option value="">{isLoading ? 'Đang tải…' : published.length ? 'Chọn bộ đề' : 'Chưa có bộ đề đã xuất bản'}</option>
								{published.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
							</Select>
						</FieldWrapper>
						<FieldWrapper id="practice-title" label="Tên bài tập" required>
							<Input id="practice-title" value={title} required onChange={(e) => setTitle(e.target.value)} />
						</FieldWrapper>
						<p className="text-sm text-text-muted">Mở ngay cho cả lớp, không giới hạn thời hạn và số lượt làm.</p>
						<div className="flex justify-end gap-2">
							<Button type="button" variant="secondary" onClick={() => setOpen(false)}>Hủy</Button>
							<Button type="submit" disabled={!quiz || !title.trim()} isLoading={create.isPending}>Giao bài</Button>
						</div>
					</form>
				</DialogContent>
			</Dialog>
		</>
	);
}

export default function AssignmentsPage() {
	const { activeRole } = useSession();
	const { classroomId } = useParams();
	const { data, isLoading } = useAssignmentsQuery(classroomId);
	const mine = activeRole === 'Student' && !classroomId;
	const [filter, setFilter] = useState('all');
	const items = data?.items ?? [];
	const filters = [
		{ id: 'all', label: 'Tất cả', rows: items },
		{ id: 'open', label: 'Đang mở', rows: items.filter((item) => item.status !== 'Closed') },
		{ id: 'closed', label: 'Đã đóng', rows: items.filter((item) => item.status === 'Closed') },
	];
	const visible = mine ? filters.find((entry) => entry.id === filter)?.rows ?? items : items;

	return (
		<div className="space-y-6">
			<PageHeader
				title={classroomId ? 'Bài tập theo lớp' : mine ? 'Bài tập của tôi' : 'Bài tập'}
				description="Theo dõi hạn nộp và trạng thái bài tập lớp"
				actions={classroomId && activeRole === 'Teacher' ? <ClassPractice classroomId={classroomId} /> : undefined}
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

			{mine && !isLoading && (
				<div className="flex gap-2 overflow-x-auto pb-1">
					{filters.map((entry) => (
						<FilterChip key={entry.id} selected={entry.id === filter} onClick={() => setFilter(entry.id)}>
							{entry.label} ({entry.rows.length})
						</FilterChip>
					))}
				</div>
			)}
			{isLoading ? (
				<div className="space-y-3">
					<Skeleton className="h-24 w-full" />
					<Skeleton className="h-24 w-full" />
				</div>
			) : visible.length > 0 ? (
				<div className="space-y-3">
					{visible.map((item) => (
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
								<div className="flex flex-wrap items-center gap-2">
									<StatusBadge label={getEnumLabel(ASSIGNMENT_MODE_LABELS, item.mode, 'Luyện tập')} tone="info" />
									<StatusBadge
										label={item.status === 'Closed' ? 'Đã đóng' : 'Đang mở'}
										tone={item.status === 'Closed' ? 'neutral' : 'success'}
									/>
									{mine && <span className="rounded-control bg-brand-default px-4 py-2 text-sm font-semibold text-on-brand-default">{item.status === 'Closed' ? 'Xem chi tiết' : 'Mở bài tập'}</span>}
								</div>
							</Card>
						</Link>
					))}
				</div>
			) : (
				<EmptyState
					variant="no-data"
					title={mine && filter !== 'all' ? 'Không có bài tập trong nhóm này' : 'Chưa có bài tập nào'}
					description="Bài tập mới giao trong lớp học sẽ hiển thị tại đây."
				/>
			)}
		</div>
	);
}
