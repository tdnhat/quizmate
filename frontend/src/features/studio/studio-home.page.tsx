import * as React from 'react';
import { FolderKanban, Layers, PenSquare, Plus, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { useSubjectsQuery } from '@/features/discover/discover.api';
import { QUIZ_STATUS_META, getEnumMeta } from '@/shared/constants/enums';
import { cn } from '@/shared/lib/cn';
import { formatLocalDateTime } from '@/shared/lib/format';
import {
	Button,
	Card,
	Dialog,
	DialogContent,
	EmptyState,
	FieldWrapper,
	Input,
	PageHeader,
	Select,
	Skeleton,
	StatusBadge,
} from '@/shared/ui';
import { useCreateBlankDraftMutation, useMyStudioQuizzesQuery } from './studio.api';

type StudioFilter = 'all' | 'Draft' | 'Published';

export default function StudioHomePage() {
	const navigate = useNavigate();
	const [filter, setFilter] = React.useState<StudioFilter>('all');
	const [createOpen, setCreateOpen] = React.useState(false);
	const [title, setTitle] = React.useState('');
	const [subjectId, setSubjectId] = React.useState('');

	const { data, isLoading } = useMyStudioQuizzesQuery();
	const { data: subjects } = useSubjectsQuery();
	const createDraft = useCreateBlankDraftMutation();

	const filtered = React.useMemo(() => {
		const items = data?.items ?? [];
		if (filter === 'all') return items;
		return items.filter((item) => item.status === filter);
	}, [data?.items, filter]);

	const handleCreateManual = (e: React.FormEvent) => {
		e.preventDefault();
		if (!title.trim() || !subjectId) return;
		createDraft.mutate(
			{ title: title.trim(), subjectId: Number(subjectId) },
			{
				onSuccess: (created) => {
					setCreateOpen(false);
					toast.success('Đã tạo bản nháp mới');
					navigate(APP_ROUTES.quizEdit(created.id));
				},
			},
		);
	};

	return (
		<div className="space-y-6">
			<PageHeader
				title="Studio & Bộ đề"
				description="Khởi tạo bộ đề mới bằng Trợ lý AI, soạn thủ công, chọn từ Ngân hàng hoặc từ Ma trận đề"
				actions={
					<Button variant="primary" onClick={() => setCreateOpen(true)}>
						<Plus className="size-4" aria-hidden="true" />
						<span>Tạo bộ đề mới</span>
					</Button>
				}
			/>

			{/* 4 Entry Cards */}
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
				<button type="button" onClick={() => setCreateOpen(true)} className="text-left cursor-pointer">
					<Card variant="interactive" className="flex h-full flex-col gap-2 p-5">
						<span className="flex size-10 items-center justify-center rounded-control bg-brand-subtle text-brand-strong">
							<Sparkles className="size-5" aria-hidden="true" />
						</span>
						<h2 className="type-h3 text-text-default">Trợ lý AI</h2>
						<p className="type-caption text-text-subtle">Trò chuyện và đính kèm tài liệu để sinh câu hỏi</p>
					</Card>
				</button>
				<button type="button" onClick={() => setCreateOpen(true)} className="text-left cursor-pointer">
					<Card variant="interactive" className="flex h-full flex-col gap-2 p-5">
						<span className="flex size-10 items-center justify-center rounded-control bg-brand-subtle text-brand-strong">
							<PenSquare className="size-5" aria-hidden="true" />
						</span>
						<h2 className="type-h3 text-text-default">Tạo thủ công</h2>
						<p className="type-caption text-text-subtle">Soạn từng câu với đầy đủ 6 dạng câu hỏi</p>
					</Card>
				</button>
				<Link to={APP_ROUTES.questionBank}>
					<Card variant="interactive" className="flex h-full flex-col gap-2 p-5">
						<span className="flex size-10 items-center justify-center rounded-control bg-brand-subtle text-brand-strong">
							<Layers className="size-5" aria-hidden="true" />
						</span>
						<h2 className="type-h3 text-text-default">Từ Ngân hàng</h2>
						<p className="type-caption text-text-subtle">Chọn lọc câu hỏi cá nhân và công khai</p>
					</Card>
				</Link>
				<Link to={APP_ROUTES.examMatrix}>
					<Card variant="interactive" className="flex h-full flex-col gap-2 p-5">
						<span className="flex size-10 items-center justify-center rounded-control bg-brand-subtle text-brand-strong">
							<FolderKanban className="size-5" aria-hidden="true" />
						</span>
						<h2 className="type-h3 text-text-default">Từ Ma trận đề</h2>
						<p className="type-caption text-text-subtle">Phân bổ câu theo chủ đề và mức độ nhận thức</p>
					</Card>
				</Link>
			</div>

			{/* My Quizzes */}
			<section className="space-y-4">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<h2 className="type-h2 text-text-default">Bộ đề của tôi</h2>
					<div className="flex gap-2">
						{(
							[
								{ key: 'all', label: 'Tất cả' },
								{ key: 'Draft', label: 'Bản nháp' },
								{ key: 'Published', label: 'Đã xuất bản' },
							] as Array<{ key: StudioFilter; label: string }>
						).map((tab) => (
							<button
								key={tab.key}
								type="button"
								onClick={() => setFilter(tab.key)}
								className={cn(
									'min-h-[36px] rounded-full border px-3.5 text-xs font-medium cursor-pointer',
									filter === tab.key
										? 'border-brand-default bg-brand-subtle text-on-brand-subtle font-semibold'
										: 'border-border-control bg-surface-default text-text-subtle hover:bg-surface-subtle',
								)}
							>
								{tab.label}
							</button>
						))}
					</div>
				</div>

				{isLoading ? (
					<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
						<Skeleton className="h-32 w-full" />
						<Skeleton className="h-32 w-full" />
						<Skeleton className="h-32 w-full" />
					</div>
				) : filtered.length > 0 ? (
					<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
						{filtered.map((quiz) => {
							const meta = getEnumMeta(
								QUIZ_STATUS_META,
								quiz.hasUnpublishedChanges ? 'PublishedWithChanges' : quiz.status,
							);
							return (
								<Link key={quiz.id} to={APP_ROUTES.quizEdit(quiz.id)}>
									<Card variant="interactive" className="flex h-full flex-col gap-2.5 p-5">
										<div className="flex items-start justify-between gap-2">
											<h3 className="type-h3 line-clamp-2 text-text-default clamp-vi">{quiz.title}</h3>
											<StatusBadge label={meta.label} tone={meta.tone} />
										</div>
										<div className="mt-auto flex items-center justify-between border-t border-border-subtle pt-2 text-xs text-text-muted">
											<span className="type-numeric font-medium text-text-default">
												{quiz.questionCount} câu
											</span>
											<span>{formatLocalDateTime(quiz.updatedAt ?? quiz.createdAt)}</span>
										</div>
									</Card>
								</Link>
							);
						})}
					</div>
				) : (
					<EmptyState
						variant={filter === 'all' ? 'no-data' : 'no-results'}
						title="Chưa có bộ đề nào trong mục này"
						description="Tạo bộ đề mới để bắt đầu soạn thảo trong Studio."
					/>
				)}
			</section>

			<Dialog open={createOpen} onOpenChange={setCreateOpen}>
				<DialogContent
					size="sm"
					title="Tạo bộ đề mới"
					footer={
						<>
							<Button variant="secondary" onClick={() => setCreateOpen(false)}>Hủy</Button>
							<Button
								type="submit"
								form="new-quiz-form"
								variant="primary"
								isLoading={createDraft.isPending}
							>
								Mở Studio
							</Button>
						</>
					}
				>
					<form id="new-quiz-form" onSubmit={handleCreateManual} className="space-y-4">
						<FieldWrapper id="new-quiz-title" label="Tiêu đề bộ đề" required>
							<Input
								id="new-quiz-title"
								value={title}
								onChange={(e) => setTitle(e.target.value)}
								placeholder="Ví dụ: Đề kiểm tra 15 phút Toán 8"
							/>
						</FieldWrapper>
						<FieldWrapper id="new-quiz-subject" label="Môn học" required>
							<Select
								id="new-quiz-subject"
								value={subjectId}
								onChange={(e) => setSubjectId(e.target.value)}
							>
								<option value="">Chọn môn học</option>
								{(subjects?.items ?? []).map((subject) => (
									<option key={subject.id} value={subject.id}>
										{subject.name}
									</option>
								))}
							</Select>
						</FieldWrapper>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}
