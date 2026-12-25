import * as React from 'react';
import { Plus, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { PageTopbar } from '@/layouts/app-shell';
import { isApiError } from '@/shared/api/api-error';
import { useSession } from '@/shared/auth/use-session';
import { formatJoinCode } from '@/shared/lib/format';
import {
	Alert,
	Button,
	Card,
	CheckboxField,
	Dialog,
	DialogContent,
	EmptyState,
	FieldWrapper,
	Input,
	PageHeader,
	Skeleton,
	StatusBadge,
	Textarea,
} from '@/shared/ui';
import {
	useCreateClassroomMutation,
	useEnrolledClassroomsQuery,
	useJoinClassroomMutation,
	useTeachingClassroomsQuery,
} from './classrooms.api';

export default function ClassroomsPage() {
	const { activeRole } = useSession();
	const isTeacher = activeRole === 'Teacher' || activeRole === 'Admin';

	const [createOpen, setCreateOpen] = React.useState(false);
	const [name, setName] = React.useState('');
	const [description, setDescription] = React.useState('');
	const [requireApproval, setRequireApproval] = React.useState(true);
	const [createError, setCreateError] = React.useState<string | null>(null);

	const [joinOpen, setJoinOpen] = React.useState(false);
	const [joinCode, setJoinCode] = React.useState('');
	const [joinError, setJoinError] = React.useState<string | null>(null);

	const teaching = useTeachingClassroomsQuery(isTeacher);
	const enrolled = useEnrolledClassroomsQuery(!isTeacher);
	const list = isTeacher ? teaching.data : enrolled.data;
	const isLoading = isTeacher ? teaching.isLoading : enrolled.isLoading;

	const createMutation = useCreateClassroomMutation();
	const joinMutation = useJoinClassroomMutation();

	const handleCreate = (e: React.FormEvent) => {
		e.preventDefault();
		setCreateError(null);
		if (!name.trim()) {
			setCreateError('Vui lòng nhập tên lớp học.');
			return;
		}
		createMutation.mutate(
			{ name: name.trim(), description: description.trim() || undefined, requireApproval },
			{
				onSuccess: () => {
					setCreateOpen(false);
					setName('');
					setDescription('');
					toast.success('Đã tạo lớp học mới');
				},
				onError: (err) => setCreateError(isApiError(err) ? err.message : 'Không thể tạo lớp học.'),
			},
		);
	};

	const handleJoin = (e: React.FormEvent) => {
		e.preventDefault();
		setJoinError(null);
		const code = formatJoinCode(joinCode);
		if (code.length < 4) {
			setJoinError('Vui lòng nhập Mã tham gia hợp lệ.');
			return;
		}
		joinMutation.mutate(code, {
			onSuccess: () => {
				setJoinOpen(false);
				setJoinCode('');
				toast.success('Đã gửi yêu cầu tham gia lớp');
			},
			onError: (err) => setJoinError(isApiError(err) ? err.message : 'Không tìm thấy lớp học phù hợp.'),
		});
	};

	return (
		<div className="space-y-6">
			<PageTopbar items={[{ label: 'Tổng quan', to: APP_ROUTES.home }, { label: 'Lớp học' }]} />
			<PageHeader
				title="Lớp học"
				description={isTeacher ? 'Quản lý danh sách lớp, thành viên và bài tập' : 'Các lớp học bạn đang tham gia'}
				actions={
					isTeacher ? (
						<Button variant="primary" onClick={() => setCreateOpen(true)}>
							<Plus className="size-4" aria-hidden="true" />
							<span>Tạo lớp học</span>
						</Button>
					) : (
						<Button variant="primary" onClick={() => setJoinOpen(true)}>
							<Users className="size-4" aria-hidden="true" />
							<span>Tham gia lớp</span>
						</Button>
					)
				}
			/>

			{isLoading ? (
				<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
					<Skeleton className="h-32 w-full" />
					<Skeleton className="h-32 w-full" />
					<Skeleton className="h-32 w-full" />
				</div>
			) : list && list.items.length > 0 ? (
				<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
					{list.items.map((cls) => (
						<Link key={cls.id} to={APP_ROUTES.classroom(cls.id)}>
							<Card variant="interactive" className="flex h-full flex-col gap-2.5 p-5">
								<div className="flex items-start justify-between gap-2">
									<h2 className="type-h3 truncate text-text-default">{cls.name}</h2>
									<StatusBadge
										label={cls.isArchived ? 'Đã lưu trữ' : 'Đang hoạt động'}
										tone={cls.isArchived ? 'neutral' : 'success'}
									/>
								</div>
								{cls.description && (
									<p className="line-clamp-2 text-sm text-text-subtle clamp-vi">{cls.description}</p>
								)}
								<div className="mt-auto flex items-center justify-between border-t border-border-subtle pt-2.5 text-xs text-text-muted">
									<span>
										Mã: <strong className="join-code-display text-brand-strong">{formatJoinCode(cls.joinCode)}</strong>
									</span>
									{cls.memberCount !== undefined && (
										<span className="type-numeric">{cls.memberCount} học sinh</span>
									)}
								</div>
							</Card>
						</Link>
					))}
				</div>
			) : (
				<EmptyState
					variant="no-data"
					title={isTeacher ? 'Chưa có lớp học nào' : 'Bạn chưa tham gia lớp học nào'}
					description={
						isTeacher
							? 'Tạo lớp học để mời học sinh và theo dõi tiến độ học tập.'
							: 'Nhập Mã tham gia do giáo viên cung cấp để vào lớp.'
					}
					action={
						<Button variant="primary" onClick={() => (isTeacher ? setCreateOpen(true) : setJoinOpen(true))}>
							{isTeacher ? 'Tạo lớp học đầu tiên' : 'Tham gia bằng mã'}
						</Button>
					}
				/>
			)}

			<Dialog open={createOpen} onOpenChange={setCreateOpen}>
				<DialogContent
					title="Tạo lớp học mới"
					footer={
						<>
							<Button variant="secondary" onClick={() => setCreateOpen(false)}>Hủy</Button>
							<Button type="submit" form="create-classroom-form" variant="primary" isLoading={createMutation.isPending}>
								Tạo lớp
							</Button>
						</>
					}
				>
					<form id="create-classroom-form" onSubmit={handleCreate} className="space-y-4">
						{createError && <Alert tone="danger">{createError}</Alert>}
						<FieldWrapper id="cls-name" label="Tên lớp học" required>
							<Input autoFocus id="cls-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Toán 8A1" />
						</FieldWrapper>
						<FieldWrapper id="cls-desc" label="Mô tả">
							<Textarea id="cls-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ghi chú ngắn gọn về lớp học" />
						</FieldWrapper>
						<CheckboxField
							label="Yêu cầu giáo viên duyệt trước khi học sinh vào lớp"
							checked={requireApproval}
							onChange={(e) => setRequireApproval(e.target.checked)}
						/>
					</form>
				</DialogContent>
			</Dialog>

			<Dialog open={joinOpen} onOpenChange={setJoinOpen}>
				<DialogContent
					size="sm"
					title="Tham gia lớp học"
					footer={
						<>
							<Button variant="secondary" onClick={() => setJoinOpen(false)}>Hủy</Button>
							<Button type="submit" form="join-classroom-form" variant="primary" isLoading={joinMutation.isPending}>
								Gửi yêu cầu
							</Button>
						</>
					}
				>
					<form id="join-classroom-form" onSubmit={handleJoin} className="space-y-4">
						{joinError && <Alert tone="danger">{joinError}</Alert>}
						<FieldWrapper id="cls-join-code" label="Mã tham gia lớp học" required>
							<Input
								id="cls-join-code"
								value={joinCode}
								onChange={(e) => setJoinCode(e.target.value)}
								placeholder="Ví dụ: CLS92K"
								className="join-code-display"
							/>
						</FieldWrapper>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}
