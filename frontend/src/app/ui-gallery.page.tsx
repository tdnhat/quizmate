import * as React from 'react';
import { BookOpen, ClipboardCheck, Gamepad2, Home, Layers, Menu, ShieldAlert, Trash2, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import {
	ATTEMPT_SOURCE_LABELS,
	QUIZ_STATUS_META,
	getEnumLabel,
	getEnumMeta,
} from '@/shared/constants/enums';
import { formatJoinCode, formatWeeklyDigestSchedule } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import {
	Alert,
	ArcadeHudBar,
	BrandLogo,
	Button,
	Card,
	CheckboxField,
	ConfirmDialog,
	DataTable,
	Dialog,
	EmptyState,
	FieldWrapper,
	IconButton,
	Input,
	KpiCard,
	ListToolbar,
	LoadError,
	Pagination,
	RadioField,
	Select,
	SheetContent,
	StatusBadge,
	SwitchField,
	Textarea,
	type ColumnDef,
} from '@/shared/ui';

interface SampleQuiz {
	id: number;
	title: string;
	subject: string;
	source: string;
	questionCount: number;
	status: string;
}

const SAMPLE_QUIZZES: SampleQuiz[] = [
	{
		id: 1,
		title: 'Phương trình bậc nhất một ẩn',
		subject: 'Toán 8',
		source: 'Solo',
		questionCount: 15,
		status: 'Published',
	},
	{
		id: 2,
		title: 'Ôn tập chương Điện học cơ bản',
		subject: 'Vật lí 9',
		source: 'Assignment',
		questionCount: 20,
		status: 'PublishedWithChanges',
	},
	{
		id: 3,
		title: 'Động từ bất quy tắc thường gặp',
		subject: 'Tiếng Anh 7',
		source: 'SmartPractice',
		questionCount: 12,
		status: 'Draft',
	},
	{
		id: 4,
		title: 'Chuyên đề Hàm số bậc hai',
		subject: 'Toán 10',
		source: 'Retry',
		questionCount: 25,
		status: 'Archived',
	},
];

const COLOR_SWATCHES = [
	{ name: 'brand-strong', value: '#005A71', className: 'bg-brand-strong text-white' },
	{ name: 'brand-default', value: '#0E7490', className: 'bg-brand-default text-white' },
	{ name: 'brand-subtle', value: '#DEF4FF', className: 'bg-brand-subtle text-on-brand-subtle' },
	{ name: 'success-container', value: '#DCFCE7', className: 'bg-success-container text-on-success-container' },
	{ name: 'warning-container', value: '#FEF3C7', className: 'bg-warning-container text-on-warning-container' },
	{ name: 'danger-container', value: '#FFDAD6', className: 'bg-danger-container text-on-danger-container' },
];

const GALLERY_SECTIONS = [
	{ id: 'tokens', label: 'Màu & Chữ' },
	{ id: 'controls', label: 'Nút & Biểu mẫu' },
	{ id: 'badges', label: 'Nhãn & Bộ lọc' },
	{ id: 'table', label: 'Bảng dữ liệu' },
	{ id: 'overlays', label: 'Hộp thoại & Thông báo' },
	{ id: 'states', label: 'Trạng thái hệ thống' },
	{ id: 'arcade', label: 'Arcade Kit' },
];

const columns: ColumnDef<SampleQuiz>[] = [
	{
		key: 'title',
		header: 'Bộ đề',
		cell: (row) => (
			<div className="min-w-0">
				<p className="font-medium text-text-default">{row.title}</p>
				<p className="type-caption text-text-muted">{row.subject}</p>
			</div>
		),
	},
	{
		key: 'source',
		header: 'Nguồn làm bài',
		cell: (row) => <span className="text-sm text-text-subtle">{getEnumLabel(ATTEMPT_SOURCE_LABELS, row.source)}</span>,
	},
	{
		key: 'count',
		header: 'Số câu',
		align: 'right',
		cell: (row) => <span className="type-numeric font-semibold text-text-default">{row.questionCount}</span>,
	},
	{
		key: 'status',
		header: 'Trạng thái',
		cell: (row) => {
			const meta = getEnumMeta(QUIZ_STATUS_META, row.status);
			return <StatusBadge label={meta.label} tone={meta.tone} />;
		},
	},
];

/**
 * Interactive UI Gallery matching Stitch frames:
 * - 00.02 (Desktop 1440px)
 * - 00.03 (Tablet 834px with 72px rail + hamburger + avatar)
 * - 00.04 (Mobile 390px with sticky h-14 topbar + Q logo + 5-tab bar + bottom-sheet specimen)
 */
export default function UiGalleryPage() {
	const [search, setSearch] = React.useState('');
	const [page, setPage] = React.useState(1);
	const [activeChip, setActiveChip] = React.useState('Tất cả');
	const [switchOn, setSwitchOn] = React.useState(true);
	const [confirmOpen, setConfirmOpen] = React.useState(false);
	const [drawerOpen, setDrawerOpen] = React.useState(false);
	const [sheetOpen, setSheetOpen] = React.useState(false);
	const [muted, setMuted] = React.useState(false);
	const [paused, setPaused] = React.useState(false);

	const filtered = React.useMemo(() => {
		const keyword = search.trim().toLowerCase();
		return SAMPLE_QUIZZES.filter((item) => {
			const matchText = !keyword || item.title.toLowerCase().includes(keyword) || item.subject.toLowerCase().includes(keyword);
			const matchChip = activeChip === 'Tất cả' || getEnumMeta(QUIZ_STATUS_META, item.status).label === activeChip;
			return matchText && matchChip;
		});
	}, [search, activeChip]);

	return (
		<div className="flex min-h-dvh w-full">
			{/* Desktop sidebar (1440px) */}
			<aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border-subtle bg-surface-default lg:flex">
				<div className="flex h-16 items-center border-b border-border-subtle px-5">
					<BrandLogo roleLabel="HỆ THỐNG THIẾT KẾ" />
				</div>
				<div className="px-4 pt-3 pb-1 text-xs font-medium text-text-muted">
					Bộ mẫu giao diện Light Cyan
				</div>
				<nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Danh mục mẫu">
					{GALLERY_SECTIONS.map((section) => (
						<a
							key={section.id}
							href={`#${section.id}`}
							className="flex min-h-[40px] items-center rounded-control px-3 text-sm font-medium text-text-subtle hover:bg-brand-subtle hover:text-on-brand-subtle transition-colors"
						>
							{section.label}
						</a>
					))}
				</nav>
				<div className="border-t border-border-subtle p-4 text-xs text-text-muted">
					Chỉ dùng chế độ sáng · Nền vở ô li toàn trang · Báo cáo tuần: {formatWeeklyDigestSchedule()}
				</div>
			</aside>

			{/* Tablet icon rail (834px) */}
			<aside className="sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col items-center border-r border-border-subtle bg-surface-default md:flex lg:hidden">
				<div className="flex h-16 w-full items-center justify-center border-b border-border-subtle">
					<IconButton label="Mở menu mẫu" onClick={() => setDrawerOpen(true)}>
						<Menu className="size-5" />
					</IconButton>
				</div>
				<div className="flex flex-1 flex-col items-center gap-2 py-3">
					<a href="#tokens" aria-label="Màu & Chữ" className="flex size-11 items-center justify-center rounded-control bg-brand-subtle text-on-brand-subtle">
						<Layers className="size-5" />
					</a>
					<a href="#controls" aria-label="Nút & Biểu mẫu" className="flex size-11 items-center justify-center rounded-control text-text-subtle hover:bg-surface-subtle">
						<ClipboardCheck className="size-5" />
					</a>
					<a href="#table" aria-label="Bảng dữ liệu" className="flex size-11 items-center justify-center rounded-control text-text-subtle hover:bg-surface-subtle">
						<BookOpen className="size-5" />
					</a>
					<a href="#states" aria-label="Trạng thái hệ thống" className="flex size-11 items-center justify-center rounded-control text-text-subtle hover:bg-surface-subtle">
						<ShieldAlert className="size-5" />
					</a>
					<a href="#arcade" aria-label="Arcade Kit" className="flex size-11 items-center justify-center rounded-control text-text-subtle hover:bg-surface-subtle">
						<Gamepad2 className="size-5" />
					</a>
				</div>
				<div className="border-t border-border-subtle py-3">
					<span className="flex size-10 items-center justify-center rounded-full bg-brand-subtle text-xs font-bold text-on-brand-subtle">
						LA
					</span>
				</div>
			</aside>

			<Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
				<SheetContent side="left" title="Bộ mẫu QuizMate" description="Light Mode · 3 breakpoint">
					<nav className="space-y-1">
						{GALLERY_SECTIONS.map((section) => (
							<a
								key={section.id}
								href={`#${section.id}`}
								onClick={() => setDrawerOpen(false)}
								className="flex min-h-[44px] items-center rounded-control px-3 text-sm font-medium text-text-subtle hover:bg-brand-subtle hover:text-on-brand-subtle"
							>
								{section.label}
							</a>
						))}
					</nav>
				</SheetContent>
			</Dialog>

			<div className="flex min-w-0 flex-1 flex-col">
				{/* Sticky Topbar: 56px mobile, 64px tablet/desktop */}
				<header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border-subtle bg-surface-default/95 px-4 backdrop-blur md:h-16 md:px-6">
					<div className="flex items-center gap-2.5 min-w-0">
						<BrandLogo compact className="lg:hidden" />
						<div className="min-w-0">
							<p className="truncate font-display text-sm font-bold text-text-default md:text-base">
								Bộ mẫu UI QuizMate
							</p>
							<p className="hidden type-caption text-text-muted md:block">
								Đối chiếu Desktop 1440 · Tablet 834 · Mobile 390
							</p>
						</div>
					</div>
					<div className="flex shrink-0 flex-nowrap items-center gap-1.5">
						<span className="whitespace-nowrap rounded-full border border-brand-default/25 bg-brand-subtle px-2.5 py-1 text-xs font-semibold text-on-brand-subtle">
							Light Mode
						</span>
						<span className="hidden whitespace-nowrap rounded-full border border-border-subtle bg-surface-subtle px-2.5 py-1 text-xs font-medium text-text-subtle sm:inline-flex">
							Light Cyan
						</span>
					</div>
				</header>

				<main className="mx-auto w-full max-w-[1200px] min-w-0 flex-1 space-y-8 px-4 py-6 pb-24 md:px-6 md:pb-10">
					{/* KPI Strip */}
					<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
						<KpiCard label="Bộ đề đang mở" value="42" delta="+6 tuần này" icon={<BookOpen className="size-4" />} />
						<KpiCard label="Lớp chờ duyệt" value="4" hint="Cần giáo viên xác nhận" icon={<Users className="size-4" />} />
						<KpiCard label="Mã tham gia mẫu" value={formatJoinCode('qm82ka')} hint="Hiển thị chữ hoa monospace" />
						<KpiCard label="Tỉ lệ đạt trung bình" value="84%" delta="+3.2%" />
					</div>

					{/* Tokens & Typography */}
					<section id="tokens" className="space-y-4">
						<h2 className="type-h2 text-text-default">Màu sắc & Kiểu chữ</h2>
						<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
							{COLOR_SWATCHES.map((swatch) => (
								<div key={swatch.name} className="overflow-hidden rounded-md border border-border-subtle bg-surface-default">
									<div className={cn('flex h-16 items-end p-2.5 text-xs font-semibold', swatch.className)}>
										{swatch.value}
									</div>
									<div className="px-2.5 py-2 text-xs font-medium text-text-subtle truncate">{swatch.name}</div>
								</div>
							))}
						</div>
						<Card className="space-y-3 p-5">
							<p className="type-display text-text-default">Tiêu đề chính QuizMate</p>
							<p className="type-h1 text-text-default">Tiêu đề trang (H1)</p>
							<p className="type-h2 text-text-default">Tiêu đề khu vực (H2)</p>
							<p className="type-question text-text-default">Câu hỏi mẫu: Nghiệm của phương trình 2x + 4 = 10 là bao nhiêu?</p>
							<p className="type-body text-text-subtle">Nội dung mặc định dùng Be Vietnam Pro với đủ độ đậm 400, 500, 600, 700 để rõ dấu tiếng Việt.</p>
							<p className="type-caption text-text-muted">Chú thích phụ · Lịch gửi báo cáo tuần phụ huynh: {formatWeeklyDigestSchedule()}</p>
							<p className="type-numeric text-lg font-bold text-brand-strong">08:45 · 125/150 điểm · 83.3%</p>
						</Card>
						<Alert tone="info" title="Quy tắc nền vở ô li">
							Nền lưới ô li Light Cyan được áp thống nhất toàn trang. Riêng màn chơi và Bản đồ Đảo Kho Báu trong khu vực Arcade dùng sân khấu đại dương sâu.
						</Alert>
					</section>

					{/* Controls & Forms */}
					<section id="controls" className="space-y-4">
						<h2 className="type-h2 text-text-default">Nút bấm & Biểu mẫu</h2>
						<Card className="space-y-5 p-5">
							<div className="flex flex-wrap items-center gap-2.5">
								<Button variant="primary">Xuất bản bộ đề</Button>
								<Button variant="secondary">Xem trước</Button>
								<Button variant="ghost">Hủy thay đổi</Button>
								<Button variant="danger">Xóa bộ đề</Button>
								<Button variant="arcade">Bắt đầu ải</Button>
							</div>
							<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
								<FieldWrapper id="sample-title" label="Tiêu đề bộ đề" required>
									<Input id="sample-title" defaultValue="Ôn tập Toán học kỳ 1" />
								</FieldWrapper>
								<FieldWrapper id="sample-error" label="Mã tham gia" error="Vui lòng nhập đủ 6 ký tự hợp lệ">
									<Input id="sample-error" error placeholder="Ví dụ: QM82KA" className="join-code-display" />
								</FieldWrapper>
								<FieldWrapper id="sample-select" label="Môn học">
									<Select id="sample-select" defaultValue="">
										<option value="">Chọn môn học</option>
										<option value="math">Toán</option>
										<option value="physics">Vật lí</option>
									</Select>
								</FieldWrapper>
								<FieldWrapper id="sample-disabled" label="Trường bị khóa">
									<Input id="sample-disabled" disabled value="Không thể chỉnh sửa" />
								</FieldWrapper>
							</div>
							<FieldWrapper id="sample-note" label="Nhận xét của giáo viên" hint="Hiển thị cho học sinh và phụ huynh liên kết">
								<Textarea id="sample-note" placeholder="Nhập nhận xét ngắn gọn..." />
							</FieldWrapper>
							<div className="flex flex-wrap items-center gap-6 border-t border-border-subtle pt-4">
								<CheckboxField label="Trộn thứ tự đáp án" defaultChecked />
								<div className="flex items-center gap-4">
									<RadioField name="sample-mode" label="Luyện tập" defaultChecked />
									<RadioField name="sample-mode" label="Kiểm tra" />
								</div>
								<SwitchField label="Cho phép khách tham gia" checked={switchOn} onCheckedChange={setSwitchOn} />
							</div>
						</Card>
					</section>

					{/* Badges & Filter Chips */}
					<section id="badges" className="space-y-4">
						<h2 className="type-h2 text-text-default">Nhãn trạng thái & Bộ lọc</h2>
						<Card className="space-y-4 p-5">
							<div className="flex flex-wrap items-center gap-2">
								<StatusBadge label="Bản nháp" tone="neutral" />
								<StatusBadge label="Đã xuất bản" tone="success" />
								<StatusBadge label="Chờ duyệt" tone="warning" />
								<StatusBadge label="Có thay đổi chưa xuất bản" tone="info" />
								<StatusBadge label="Đã lưu trữ" tone="neutral" />
								<StatusBadge label="Cần xử lý" tone="danger" />
							</div>
							<div className="flex flex-wrap items-center gap-2">
								{['Tất cả', 'Bản nháp', 'Đã xuất bản', 'Có thay đổi chưa xuất bản', 'Đã lưu trữ'].map((chip) => (
									<button
										key={chip}
										type="button"
										onClick={() => setActiveChip(chip)}
										className={cn(
											'min-h-[36px] rounded-full border px-3.5 text-xs font-medium transition-colors cursor-pointer',
											activeChip === chip
												? 'border-brand-default bg-brand-subtle text-on-brand-subtle font-semibold'
												: 'border-border-control bg-surface-default text-text-subtle hover:bg-surface-subtle',
										)}
									>
										{chip}
									</button>
								))}
							</div>
						</Card>
					</section>

					{/* Data Table */}
					<section id="table" className="space-y-4">
						<h2 className="type-h2 text-text-default">Bảng dữ liệu thích ứng</h2>
						<DataTable
							rows={filtered}
							columns={columns}
							getRowKey={(row) => row.id}
							caption="Danh sách bộ đề minh họa"
							header={
								<div className="flex flex-col gap-3">
									<div className="flex items-center justify-between gap-2">
										<p className="type-h3 text-text-default">Danh sách bộ đề</p>
										<span className="type-numeric rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-text-subtle">
											{filtered.length} mục
										</span>
									</div>
									<ListToolbar
										search={search}
										onSearchChange={setSearch}
										searchPlaceholder="Tìm theo tên bộ đề hoặc môn học..."
										filterChips={
											activeChip !== 'Tất cả'
												? [{ key: 'status', label: activeChip, onRemove: () => setActiveChip('Tất cả') }]
												: []
										}
										onClearAll={() => {
											setSearch('');
											setActiveChip('Tất cả');
										}}
									/>
								</div>
							}
							renderMobileCard={(row) => {
								const meta = getEnumMeta(QUIZ_STATUS_META, row.status);
								return (
									<div className="flex flex-col gap-2">
										<div className="flex items-start justify-between gap-2">
											<p className="font-semibold text-text-default">{row.title}</p>
											<StatusBadge label={meta.label} tone={meta.tone} />
										</div>
										<div className="flex items-center gap-3 text-xs text-text-subtle">
											<span>{row.subject}</span>
											<span>{getEnumLabel(ATTEMPT_SOURCE_LABELS, row.source)}</span>
											<span className="type-numeric font-semibold text-text-default">{row.questionCount} câu</span>
										</div>
									</div>
								);
							}}
						/>
						<Pagination page={page} pageSize={20} totalItems={filtered.length} onPageChange={setPage} />
					</section>

					{/* Overlays & Alerts */}
					<section id="overlays" className="space-y-4">
						<h2 className="type-h2 text-text-default">Hộp thoại, Bottom Sheet & Thông báo</h2>
						<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
							<Alert tone="success" title="Đã lưu nhận xét">
								Học sinh và phụ huynh liên kết có thể xem nhận xét ngay.
							</Alert>
							<Alert tone="danger" title="Không thể xóa môn học">
								Môn học này vẫn còn chủ đề trực thuộc. Hãy ẩn hoặc chuyển chủ đề trước khi xóa.
							</Alert>
						</div>
						<Card className="flex flex-wrap items-center gap-3 p-5">
							<div className="flex size-10 items-center justify-center rounded-full bg-danger-container text-on-danger-container">
								<Trash2 className="size-5" aria-hidden="true" />
							</div>
							<Button variant="danger" onClick={() => setConfirmOpen(true)}>
								Mở hộp thoại xác nhận
							</Button>
							<Button variant="secondary" onClick={() => setSheetOpen(true)}>
								Mở Bottom Sheet di động
							</Button>
						</Card>

						{/* Inline Bottom Sheet specimen for 00.04 */}
						<div className="mx-auto max-w-[390px] overflow-hidden rounded-t-[20px] border border-border-subtle bg-surface-default shadow-overlay">
							<div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
								<span className="h-1.5 w-10 rounded-full bg-border-control" />
							</div>
							<div className="px-4 py-3">
								<p className="font-display text-sm font-bold text-text-default">Mẫu Bottom Sheet (Mobile 390px)</p>
								<p className="mt-1 text-xs text-text-subtle">
									Dùng cho chat Trợ lý AI trong Studio và các bộ lọc nhanh trên màn hình hẹp.
								</p>
							</div>
						</div>
					</section>

					{/* System States */}
					<section id="states" className="space-y-4">
						<h2 className="type-h2 text-text-default">Trạng thái hệ thống</h2>
						<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
							<EmptyState
								variant="no-data"
								title="Chưa có bộ đề nào"
								description="Hãy tạo bộ đề đầu tiên bằng Trợ lý AI hoặc từ Ngân hàng câu hỏi."
								action={<Button variant="primary">Tạo bộ đề mới</Button>}
							/>
							<LoadError
								kind="network"
								onRetry={() => window.location.reload()}
							/>
						</div>
						<Card className="bg-notebook-grid flex flex-col items-center gap-3 p-8 text-center">
							<span className="type-numeric text-3xl font-extrabold text-brand-strong">403</span>
							<p className="type-h3 text-text-default">Bạn không có quyền truy cập trang này</p>
							<Button asChild variant="secondary">
								<Link to={APP_ROUTES.home}>Quay về trang chủ</Link>
							</Button>
						</Card>
					</section>

					{/* Arcade Web-Game HUD Kit */}
					<section id="arcade" className="space-y-4">
						<h2 className="type-h2 text-text-default">Arcade Web-Game HUD Kit</h2>
						<ArcadeHudBar
							hearts={2}
							combo={5}
							remainingSeconds={48}
							stars={2}
							coins={340}
							muted={muted}
							paused={paused}
							onToggleMute={() => setMuted((prev) => !prev)}
							onTogglePause={() => setPaused((prev) => !prev)}
						/>
					</section>
				</main>
			</div>

			{/* Mobile 5-tab bar (390px) */}
			<nav
				aria-label="Thanh tab mẫu di động"
				className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-stretch justify-around border-t border-border-subtle bg-surface-default text-text-subtle md:hidden"
			>
				{[
					{ label: 'Trang chủ', icon: Home, active: true },
					{ label: 'Khám phá', icon: BookOpen, active: false },
					{ label: 'Bài tập', icon: ClipboardCheck, active: false },
					{ label: 'Arcade', icon: Gamepad2, active: false },
					{ label: 'Hồ sơ', icon: Users, active: false },
				].map((item) => {
					const Icon = item.icon;
					return (
						<a
							key={item.label}
							href="#tokens"
							className={cn(
								'flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium',
								item.active ? 'text-brand-strong font-semibold' : 'text-text-muted',
							)}
						>
							<Icon className="size-5" aria-hidden="true" />
							<span>{item.label}</span>
						</a>
					);
				})}
			</nav>

			<ConfirmDialog
				open={confirmOpen}
				onOpenChange={setConfirmOpen}
				title="Lưu trữ lớp học này?"
				description="Lớp vẫn còn 2 bài tập đang mở. Học sinh sẽ không thể nộp bài mới sau khi lớp được lưu trữ."
				confirmLabel="Xác nhận lưu trữ"
				destructive
				onConfirm={() => setConfirmOpen(false)}
			/>

			<Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
				<SheetContent
					side="bottom"
					title="Trợ lý AI (Xem trước Mobile)"
					description="Bottom sheet có thanh kéo, cao tối đa 82% màn hình"
				>
					<p className="text-sm text-text-subtle">
						Khung trò chuyện với Trợ lý AI trong Studio sẽ hiển thị tại đây trên thiết bị di động.
					</p>
				</SheetContent>
			</Dialog>
		</div>
	);
}
