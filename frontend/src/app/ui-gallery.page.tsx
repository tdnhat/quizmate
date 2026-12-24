import { useState } from 'react';
import {
	Palette,
	Grid3X3,
	SlidersHorizontal,
	Table2,
	Bell,
	Monitor,
	Inbox,
	Lock,
	Trash2,
	LoaderCircle,
} from 'lucide-react';
import {
	Dialog,
	DialogTitle,
	DialogContent,
	DialogDescription,
	DialogFooter,
} from '@/shared/ui/dialog';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Badge } from '@/shared/ui/badge';
import { Skeleton } from '@/shared/ui/skeleton';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { Table, TableHeader, TableHead, TableRow, TableCell, TableBody } from '@/shared/ui/table';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { notify } from '@/shared/notify';

const sections = [
	['foundation', 'Màu sắc & chữ', Palette],
	['grid', 'Quy tắc vở ô li', Grid3X3],
	['forms', 'Nút & biểu mẫu', SlidersHorizontal],
	['data', 'Bảng & trạng thái', Table2],
	['feedback', 'Thông báo & hộp thoại', Bell],
	['sizes', 'Kích thước', Monitor],
] as const;
const colors = [
	'brand-strong',
	'brand-default',
	'brand-subtle',
	'background-default',
	'surface-default',
	'success-subtle',
	'warning-subtle',
	'danger-subtle',
];
const examples = [
	{ title: 'Kiểm tra 15p – Hằng đẳng thức', subject: 'Toán học', count: 15, published: true },
	{ title: 'Ôn tập Unit 6 – Lifestyles', subject: 'Tiếng Anh', count: 20, published: false },
];
function Foundation() {
	return (
		<>
			<section id="foundation" className="grid gap-4">
				<h2 className="type-h2">1. Token màu sắc, typography & khoảng cách</h2>
				<div className="grid grid-cols-4 gap-3">
					{colors.map((name) => (
						<Card key={name} layout="panel" className="gap-2 p-3">
							<div
								className="h-12 rounded-sm border border-border-subtle"
								style={{ backgroundColor: 'var(--' + name + ')' }}
							/>
							<span className="type-caption">{name}</span>
							<span className="type-small">
								{getComputedStyle(document.documentElement)
									.getPropertyValue('--' + name)
									.trim()
									.toUpperCase()}
							</span>
						</Card>
					))}
				</div>
				<Card layout="panel" className="grid grid-cols-2">
					<div className="grid gap-2">
						<span className="type-caption text-brand-default">
							Plus Jakarta Sans · Tiêu đề
						</span>
						<p className="type-h1">Tiêu đề trang (32/40)</p>
						<p className="type-h2">Tiêu đề mục (22/30)</p>
						<p className="type-h3">Tiêu đề thẻ (18/26)</p>
					</div>
					<div className="grid content-start gap-3">
						<span className="type-caption text-brand-default">
							Be Vietnam Pro · JetBrains Mono
						</span>
						<p>Văn bản chính (15/24). Tổ chức việc học và theo dõi tiến độ.</p>
						<p className="type-small">Khoảng cách 4 / 8 / 12 / 16 / 24 / 32 / 48 px</p>
						<p className="type-numeric">12 / 20 · 85% · 08:45</p>
					</div>
				</Card>
			</section>
			<section id="grid" className="grid gap-4">
				<h2 className="type-h2">2. Quy tắc sử dụng lưới vở ô li</h2>
				<div className="grid grid-cols-2 gap-4">
					<Card layout="panel" className="oli-airy">
						<Badge variant="success">Nên dùng</Badge>
						<p className="type-h3">Điểm nhấn nhẹ ở 3 vị trí</p>
						<p>Đăng nhập hoặc đăng ký, làm quen ban đầu và trạng thái trống.</p>
					</Card>
					<Card layout="panel">
						<Badge variant="destructive">Không dùng</Badge>
						<p className="type-h3">Nền trắng phẳng cho vùng dữ liệu</p>
						<p>Giữ nền trơn cho bảng, trình soạn đề và nội dung dài.</p>
					</Card>
				</div>
			</section>
		</>
	);
}

function Samples({ desktop, mobile }: { desktop: boolean; mobile: boolean }) {
	const [name, setName] = useState('ab');
	const [subject, setSubject] = useState('Tất cả môn học');
	const [search, setSearch] = useState('');
	const [selected, setSelected] = useState('Công khai');
	const [confirm, setConfirm] = useState(false);
	const [preview, setPreview] = useState(true);
	const [editing, setEditing] = useState(false);
	const invalid = name.trim().length < 3;
	const rows = examples.filter(
		(row) =>
			(subject === 'Tất cả môn học' || row.subject === subject) &&
			row.title.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')),
	);
	const remove = (
		<Button variant="destructive" onClick={() => setConfirm(true)}>
			Xóa
		</Button>
	);
	const edit = (title: string) => (
		<Button
			variant={mobile ? 'outline' : 'link'}
			onClick={() => {
				setEditing(true);
				setName(title);
				requestAnimationFrame(() => document.getElementById('sample-name')?.focus());
			}}
		>
			Chỉnh sửa
		</Button>
	);
	const empty = (
		<Card
			layout="panel"
			className="oli-airy items-center justify-center gap-2 border-dashed text-center"
		>
			<Inbox className="text-brand-default" />
			<strong>Chưa có bài nộp</strong>
			<p className="type-small">Bài nộp của học sinh sẽ xuất hiện ở đây.</p>
			<Button size="sm" onClick={() => notify.info('Đây là ví dụ trong bộ mẫu UI.')}>
				Tạo mới
			</Button>
		</Card>
	);
	return (
		<>
			<Dialog open={confirm} onOpenChange={setConfirm}>
				<DialogContent>
					<DialogTitle>Xóa bộ đề này?</DialogTitle>
					<DialogDescription>
						Đây là bản mẫu. Dữ liệu thật sẽ được giữ nguyên.
					</DialogDescription>
					<DialogFooter>
						<Button variant="outline" onClick={() => setConfirm(false)}>
							Hủy
						</Button>
						<Button
							variant="destructive"
							onClick={() => {
								setConfirm(false);
								notify.info('Đã xác nhận trong bản mẫu.');
							}}
						>
							Xác nhận xóa
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
			<section id="forms" className="grid gap-4">
				{desktop && <h2 className="type-h2">3. Nút bấm, biểu mẫu & chip</h2>}
				<Card layout="panel" className="p-4 md:p-6">
					{!desktop && (
						<h2 className="order-first type-h3">
							{mobile ? 'Nút bấm & ô nhập liệu' : 'Biểu mẫu & nút bấm'}
						</h2>
					)}
					<div className="flex flex-col gap-3 md:flex-row md:flex-wrap lg:order-first">
						<Button onClick={() => notify.info('Đây là mẫu xuất bản đề.')}>
							Xuất bản đề
						</Button>
						<Button
							variant="outline"
							onClick={() => notify.info('Đã thử lưu bản nháp.')}
						>
							Lưu bản nháp
						</Button>
						<Button variant="ghost" onClick={() => notify.info('Nút ghost')}>
							Xem trước
						</Button>
						{!mobile && remove}
						{desktop && (
							<>
								<Button loading>Đang lưu…</Button>
								<Button disabled>Vô hiệu hóa</Button>
							</>
						)}
					</div>
					<div className="order-first grid gap-3 md:grid-cols-2 lg:order-none lg:grid-cols-3">
						<Input
							aria-label="Tìm bộ đề"
							placeholder="Tìm bộ đề…"
							value={search}
							onChange={(e) => setSearch(e.target.value)}
						/>
						{!mobile && (
							<SelectField aria-label="Môn học" value={subject} onChange={setSubject}>
								{['Tất cả môn học', 'Toán học', 'Tiếng Anh'].map((item) => (
									<SelectOption key={item} value={item}>
										{item}
									</SelectOption>
								))}
							</SelectField>
						)}
						{(mobile || desktop || editing) && (
							<div className="grid gap-1 md:col-span-2 lg:col-span-1">
								<Input
									id="sample-name"
									aria-label="Tên bộ đề"
									value={name}
									onChange={(e) => setName(e.target.value)}
									aria-invalid={invalid}
									aria-describedby={invalid ? 'name-error' : undefined}
								/>
								{invalid && (
									<span
										id="name-error"
										className="type-caption text-danger-default"
									>
										Tên bộ đề cần tối thiểu 3 ký tự.
									</span>
								)}
							</div>
						)}
					</div>
					{desktop && (
						<div className="flex flex-wrap items-center gap-2">
							{['Công khai', 'Riêng tư'].map((label) => (
								<Button
									key={label}
									size="sm"
									className="rounded-full"
									variant={selected === label ? 'selected' : 'outline'}
									aria-pressed={selected === label}
									onClick={() => setSelected(label)}
								>
									{label}
								</Button>
							))}
							<Badge variant="success">Đã xuất bản</Badge>
							<Badge variant="warning">Bản nháp</Badge>
							<Badge>Đang cập nhật</Badge>
							<Badge variant="destructive">Thất bại</Badge>
						</div>
					)}
				</Card>
			</section>
			<section id="data" className="grid gap-4">
				<h2 className={desktop ? 'type-h2' : 'type-h3'}>
					{desktop
						? '4. Bảng dữ liệu & các trạng thái hệ thống'
						: mobile
							? 'Danh sách thẻ'
							: 'Bảng thu gọn'}
				</h2>
				{!rows.length ? (
					<Card layout="panel">
						Không tìm thấy bộ đề.
						<Button
							variant="outline"
							onClick={() => {
								setSearch('');
								setSubject('Tất cả môn học');
							}}
						>
							Xóa bộ lọc
						</Button>
					</Card>
				) : mobile ? (
					rows.map((row) => (
						<Card layout="panel" key={row.title} className="gap-2 p-4">
							<div className="flex justify-between">
								<Status published={row.published} />
								<span className="font-mono type-small tabular-nums">
									{row.count} câu
								</span>
							</div>
							<strong>{row.title}</strong>
							<p>{row.subject} · Lớp 8</p>
							{edit(row.title)}
						</Card>
					))
				) : (
					<Card layout="flush">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Tên bộ đề</TableHead>
									{desktop && <TableHead>Môn học</TableHead>}
									<TableHead>Trạng thái</TableHead>
									{desktop && (
										<TableHead className="text-right">Số câu</TableHead>
									)}
									<TableHead>Thao tác</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{rows.map((row) => (
									<TableRow key={row.title}>
										<TableCell>
											<strong>{row.title}</strong>
											{!desktop && (
												<p>
													{row.subject} · Lớp 8 · {row.count} câu
												</p>
											)}
										</TableCell>
										{desktop && <TableCell>{row.subject} · Lớp 8</TableCell>}
										<TableCell>
											<Status published={row.published} />
										</TableCell>
										{desktop && (
											<TableCell className="text-right font-mono tabular-nums">
												{row.count}
											</TableCell>
										)}
										<TableCell>{edit(row.title)}</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</Card>
				)}
				{desktop && (
					<div className="grid grid-cols-3 gap-4">
						<Card layout="panel">
							<strong>Đang tải</strong>
							<Skeleton className="h-4" />
							<Skeleton className="h-4 w-4/5" />
							<Skeleton className="h-8 w-1/2" />
						</Card>
						{empty}
						<Card layout="panel" className="items-center justify-center text-center">
							<Lock />
							<strong>Không có quyền truy cập (403)</strong>
							<p>Liên hệ quản trị viên để được hỗ trợ.</p>
						</Card>
					</div>
				)}
				{mobile && empty}
			</section>
			<section id="feedback" className="grid gap-4">
				{desktop && (
					<h2 className="type-h2">5. Thông báo, tác vụ nền & hộp thoại xác nhận</h2>
				)}
				<div className="grid gap-4 md:grid-cols-2">
					{!desktop && !mobile && empty}
					{!mobile && (
						<div className="grid gap-3 type-small">
							<p className="flex items-center gap-2 rounded-control bg-brand-subtle p-3 text-brand-on-subtle">
								<LoaderCircle size={16} className="motion-safe:animate-spin" />
								Đang xuất bản đề thi…
							</p>
							<p className="rounded-control bg-warning-subtle p-3 text-(--warning-on-subtle)">
								Dữ liệu kỹ năng đang được cập nhật.
							</p>
							{desktop && (
								<p className="rounded-control bg-success-subtle p-3 text-(--success-on-subtle)">
									Đã xuất bản đề thi.
								</p>
							)}
							<div className="flex items-center justify-between rounded-control bg-danger-subtle p-3 text-danger-hover">
								Không tải được dữ liệu.
								<Button
									size="sm"
									variant="outline"
									onClick={() => notify.info('Đang thử lại…')}
								>
									Thử lại
								</Button>
							</div>
						</div>
					)}
					{(desktop || mobile) && (
						<Card
							layout="panel"
							className="rounded-(--radius-overlay) shadow-overlay max-md:rounded-t-container max-md:rounded-b-none"
						>
							<div
								aria-hidden="true"
								className="mx-auto h-1 w-10 rounded-full bg-border-control md:hidden"
							/>
							{preview ? (
								<>
									<h3 className="type-h3 flex items-center gap-2">
										<Trash2 className="text-danger-default" />
										Xóa bộ đề này?
									</h3>
									<p>Thao tác này không thể hoàn tác. Đây là mẫu xác nhận xóa.</p>
									<div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
										<Button variant="outline" onClick={() => setPreview(false)}>
											Hủy
										</Button>
										<Button
											variant="destructive"
											onClick={() => {
												setConfirm(true);
											}}
										>
											Xác nhận xóa
										</Button>
									</div>
								</>
							) : (
								remove
							)}
						</Card>
					)}
				</div>
			</section>
		</>
	);
}

function Status({ published }: { published: boolean }) {
	return (
		<Badge variant={published ? 'success' : 'warning'}>
			{published ? 'Đã xuất bản' : 'Bản nháp'}
		</Badge>
	);
}

export function UiGalleryPage() {
	const mobile = useMediaQuery('(max-width: 767px)');
	const desktop = !useMediaQuery('(max-width: 1023px)');
	const nav = desktop ? sections : sections.slice(2, 5);
	return (
		<div lang="vi" className="min-h-screen bg-background md:pl-[72px] lg:pl-64">
			<aside className="fixed inset-x-0 bottom-0 z-10 flex h-16 flex-col border-t bg-surface-default md:inset-y-0 md:right-auto md:h-auto md:w-[72px] md:border-t-0 md:border-r md:p-3 lg:w-64 lg:p-5">
				<div className="mb-6 hidden items-center gap-3 md:flex">
					<span className="grid size-10 place-items-center rounded-control bg-brand-strong type-h3 text-text-on-brand">
						Q
					</span>
					<strong className="hidden lg:block">QuizMate</strong>
				</div>
				<nav
					aria-label="Các nhóm mẫu"
					className="flex h-full justify-around md:h-auto md:flex-col md:gap-2"
				>
					{nav.map(([id, label, Icon]) => (
						<a
							key={id}
							href={'#' + id}
							aria-label={label}
							className="flex flex-1 flex-col items-center justify-center gap-1 rounded-control p-2 text-center type-caption hover:bg-brand-subtle focus-visible:bg-brand-subtle md:py-3 lg:flex-row lg:justify-start lg:gap-3 lg:type-small"
						>
							<Icon size={18} />
							<span className="md:hidden lg:inline">
								{mobile
									? (
											{
												forms: 'Biểu mẫu',
												data: 'Dữ liệu',
												feedback: 'Thông báo',
											} as Record<string, string>
										)[id]
									: label}
							</span>
						</a>
					))}
				</nav>
			</aside>
			<header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border-subtle bg-surface-default px-4 md:h-16 md:px-8">
				<h1 className="type-h3">
					Bộ mẫu UI{desktop ? ' dùng chung' : mobile ? '' : ' — Máy tính bảng'}
				</h1>
				<Badge>Chế độ sáng</Badge>
			</header>
			<main className="mx-auto grid max-w-5xl gap-5 px-4 pt-5 pb-24 md:gap-6 md:px-6 lg:gap-10 lg:p-8">
				{desktop ? (
					<Foundation />
				) : (
					!mobile && (
						<div className="grid grid-cols-2 gap-4">
							<Card layout="panel">
								<strong>Tổng bộ đề</strong>
								<span className="font-mono type-h2 tabular-nums text-brand-strong">
									42
								</span>
							</Card>
							<Card layout="panel">
								<strong>Lớp đang dạy</strong>
								<span className="font-mono type-h2 tabular-nums">4</span>
							</Card>
						</div>
					)
				)}
				<Samples desktop={desktop} mobile={mobile} />
				{desktop && (
					<Card layout="panel" id="sizes">
						<h2 className="type-h2">6. Bố cục ở ba kích thước</h2>
						<p>
							1440 px · Thanh bên 256 px. 834 px · Thanh biểu tượng 72 px. 390 px ·
							Danh sách thẻ và điều hướng đáy.
						</p>
					</Card>
				)}
			</main>
		</div>
	);
}
export default UiGalleryPage;
