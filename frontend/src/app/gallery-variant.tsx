import { useState } from 'react';
import { LayoutGrid, Moon, Sun } from 'lucide-react';
import { poses } from '@/shared/brand/notebook';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Switch } from '@/shared/ui/switch';
import { SearchBox } from '@/shared/ui/search-box';
import { TagInput } from '@/shared/ui/tag-input';
import { Progress } from '@/shared/ui/progress';

type Mode = 'mobile' | 'tablet' | 'dark';
const content = {
	mobile: {
		title: 'UI Gallery Mobile',
		caption: '390px · Vở Ô Li & Kiu',
		label: 'v2.1',
		nav: ['Vở ô li', 'Thẻ', 'TagInput & Search', 'Bottom Sheet'],
		titleHero: 'Học đều mỗi ngày',
		body: 'Lưới ô li dịu nhẹ giữ nội dung dễ đọc trên màn hình 390px.',
		buttons: ['Luyện tập ngay', 'Khám phá'],
		tags: ['Đại số', 'Lớp 8'],
		cards: [
			[
				'Toán học · Lớp 8',
				'20 câu · 15 phút',
				'Hằng đẳng thức đáng nhớ',
				'Ôn tập 7 hằng đẳng thức cơ bản kèm ví dụ giải nhanh.',
				'4.9 ★ (128 đánh giá)',
				'Làm bài',
			],
		],
	},
	tablet: {
		title: 'Thư viện QuizMate — Tablet',
		caption: 'Khung chuẩn 768px · Bố cục 2 cột · Vở Ô Li & Kiu',
		label: '768 × 1024',
		nav: ['Vở ô li & Kiu', 'Lưới thẻ 2 cột', 'TagInput & SearchBox', 'Drawer & Dialog'],
		titleHero: 'Không gian học tập thân thiện trên Tablet',
		body: 'Hệ thống lưới 2 cột cân đối, giữ lề đỏ vở học sinh ở vùng chào mừng và giữ sạch nền thẻ nội dung.',
		buttons: ['Tạo đề mới', 'Xem bộ sưu tập'],
		tags: ['Hình học', 'Ôn thi'],
		cards: [
			[
				'Khoa học tự nhiên',
				'25 câu',
				'Cấu tạo nguyên tử & Bảng tuần hoàn',
				'Tổng hợp câu hỏi trắc nghiệm kèm sơ đồ minh họa dễ nhớ.',
				'4.8 ★ (94)',
				'Xem đề',
			],
			[
				'Tiếng Anh · B1',
				'30 câu',
				'Thì hiện tại hoàn thành & Câu điều kiện',
				'Luyện tập ngữ pháp trọng tâm với giải thích từng đáp án.',
				'4.9 ★ (210)',
				'Xem đề',
			],
		],
	},
	dark: {
		title: 'Thư viện QuizMate — Chế độ tối (Dark Mode)',
		caption: '1440px · Nền #101416 · Lưới Vở Ô Li tối & Kiu Friendly Cyan',
		label: 'Dark · 1440 × 1024',
		nav: [
			'Vở ô li tối & Kiu',
			'Thẻ & Chỉ số',
			'TagInput & SearchBox',
			'Dialog, Drawer & Toast',
		],
		titleHero: 'Ôn luyện ban đêm dịu mắt',
		body: 'Đường kẻ ô li xanh ngọc trầm giữ cảm giác trang vở quen thuộc mà không gây chói, kết hợp điểm nhấn cyan #81D1F0.',
		buttons: ['Bắt đầu phiên học', 'Chế độ đọc chậm'],
		tags: ['Python', 'Vòng lặp'],
		cards: [
			[
				'Tin học · Python',
				'18 câu',
				'Cấu trúc rẽ nhánh & Vòng lặp',
				'Thực hành đọc hiểu đoạn mã và dự đoán kết quả đầu ra.',
				'4.9 ★ (152)',
				'Luyện tập',
			],
			[
				'Lịch sử · Lớp 9',
				'24 câu',
				'Các mốc lịch sử Việt Nam hiện đại',
				'Hệ thống sự kiện theo dòng thời gian, dễ ôn tập trước kỳ thi.',
				'Mới cập nhật',
				'Luyện tập',
			],
		],
	},
};
const anchors = ['kiu', 'cards', 'forms', 'confirm'];
function SearchSamples({ mode }: { mode: Mode }) {
	const mobile = mode === 'mobile';
	const [tags, setTags] = useState(content[mode].tags);
	const [search, setSearch] = useState('');
	const choices = mobile
		? ['Phương trình bậc nhất · Toán 8', 'Phương trình hóa học · KHTN']
		: mode === 'dark'
			? ['Hàm đệ quy cơ bản · Tin học 11']
			: ['Định lý Pytago · Toán 8'];
	const matches = choices.filter((x) => x.toLowerCase().includes(search.trim().toLowerCase()));
	return (
		<section id="forms" className="grid gap-4">
			<h2 className="type-h3">
				3. {mobile ? 'TagInput & SearchBox' : 'Biểu mẫu: TagInput & SearchBox'}
			</h2>
			<div className="grid gap-4 sm:grid-cols-2">
				<Card layout="panel">
					<h3 className="type-caption">
						{mobile ? 'TagInput — Chủ đề bài học' : 'TagInput (Focus & Error)'}
					</h3>
					<TagInput
						value={tags}
						onChange={setTags}
						maxTags={5}
						ariaLabel="Chủ đề bài học"
						placeholder="Thêm thẻ"
					/>
					{mobile && <p className="type-small">Tối đa 5 thẻ · Chạm × để xóa thẻ.</p>}
					<p className="rounded-control border border-danger-default bg-danger-subtle p-3 type-small text-danger-hover">
						{mobile
							? 'Thẻ “Đại số” đã tồn tại trong danh sách.'
							: mode === 'tablet'
								? 'Vượt quá 5 thẻ cho phép'
								: 'Thẻ “Python” đã có sẵn trong bộ lọc'}
					</p>
				</Card>
				<Card layout="panel">
					<h3 className="type-caption">SearchBox — Các trạng thái</h3>
					<SearchBox
						ariaLabel="Tìm bộ đề"
						width="100%"
						value={search}
						onChange={setSearch}
						placeholder="Tìm bộ đề"
						debounceMs={0}
					/>
					{matches.map((x) => (
						<button
							key={x}
							className="text-left type-small text-brand-strong"
							onClick={() => setSearch(x)}
						>
							{x}
						</button>
					))}
					{(!search || !matches.length) && (
						<div className="rounded-control bg-surface-muted p-3 type-small">
							Không tìm thấy kết quả phù hợp
							{mobile && <p>Thử từ khóa ngắn hơn hoặc bỏ bộ lọc môn học.</p>}
						</div>
					)}
				</Card>
			</div>
		</section>
	);
}
function OverlaySamples({ mode }: { mode: Mode }) {
	const [open, setOpen] = useState(true);
	const [subject, setSubject] = useState('Tất cả môn');
	const dark = mode === 'dark';
	if (mode === 'mobile')
		return (
			<section id="confirm" className="grid gap-3">
				<div className="flex items-center justify-between">
					<h2 className="type-h3">4. Bottom Sheet (Overlay)</h2>
					<Button size="sm" onClick={() => setOpen(true)}>
						Mở thử
					</Button>
				</div>
				<div className="flex min-h-52 flex-col justify-end overflow-hidden rounded-container bg-black/25">
					<p className="p-4 type-small">Lớp nền mờ (Scrim) phía sau</p>
					{open && (
						<div className="grid gap-3 rounded-t-(--radius-hero) bg-surface-default p-4">
							<div className="flex justify-between">
								<strong>Bộ lọc đề thi</strong>
								<button onClick={() => setOpen(false)}>Đóng</button>
							</div>
							<div className="flex flex-wrap gap-2">
								{['Tất cả môn', 'Toán học', 'Tiếng Anh'].map((x) => (
									<Button
										key={x}
										size="sm"
										variant={subject === x ? 'selected' : 'outline'}
										aria-pressed={subject === x}
										onClick={() => setSubject(x)}
									>
										{x}
									</Button>
								))}
							</div>
							<Button onClick={() => setOpen(false)}>Áp dụng bộ lọc</Button>
						</div>
					)}
				</div>
			</section>
		);
	return (
		<section id="confirm" className="grid gap-4">
			<h2 className="type-h3">
				4.{' '}
				{dark ? 'Dialog, Drawer & Toast (Dark Overlay)' : 'Side Drawer & Dialog (Tablet)'}
			</h2>
			<div className={'grid gap-4 ' + (dark ? 'grid-cols-3' : 'grid-cols-2')}>
				<Card layout="panel">
					<strong>{dark ? 'Lưu bản nháp đề thi?' : 'Xác nhận xuất bản đề'}</strong>
					<p className="type-small">
						{dark
							? 'Thay đổi mới nhất sẽ được đồng bộ vào thư viện cá nhân.'
							: 'Đề thi sẽ hiển thị cho học sinh trong lớp 8A1 ngay sau khi lưu.'}
					</p>
					<div className="flex justify-end gap-2">
						<Button size="sm" variant="outline">
							{dark ? 'Bỏ qua' : 'Hủy'}
						</Button>
						<Button size="sm">{dark ? 'Lưu nháp' : 'Xuất bản'}</Button>
					</div>
				</Card>
				<Card layout="panel">
					<strong>{dark ? 'Ngăn tùy chọn' : 'Chi tiết câu hỏi'}</strong>
					{dark ? (
						['Trộn thứ tự câu hỏi', 'Hiện giải thích sau mỗi câu'].map((x) => (
							<label key={x} className="flex justify-between type-small">
								{x}
								<Switch />
							</label>
						))
					) : (
						<>
							<p className="type-small">
								Ngăn bên phải trượt vào trên Tablet 768px để xem nhanh đáp án và ghi
								chú.
							</p>
							<Button size="sm">Chèn vào đề</Button>
						</>
					)}
				</Card>
				{dark && (
					<div className="grid content-start gap-4 type-small">
						<p className="rounded-control bg-success-subtle p-4">
							Đã lưu 18 câu hỏi vào đề · Hoàn tác
						</p>
						<p className="rounded-control bg-warning-subtle p-4">
							Mất kết nối tạm thời, đang thử lại...
						</p>
					</div>
				)}
			</div>
		</section>
	);
}
export function GalleryVariant({
	mode,
	dark,
	onTheme,
}: {
	mode: Mode;
	dark: boolean;
	onTheme: () => void;
}) {
	const mobile = mode === 'mobile',
		wide = mode === 'dark',
		c = content[mode];
	return (
		<div data-ui-gallery={mode} className="min-h-dvh bg-background-default text-text-default">
			<header className="sticky top-0 z-30 border-b border-border-control bg-surface-default">
				<div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:px-8">
					<div className="flex items-center gap-3">
						<LayoutGrid />
						<div className="grow">
							<h1 className={mobile ? 'type-h3' : 'type-h2'}>{c.title}</h1>
							<p className="type-small text-text-subtle">{c.caption}</p>
						</div>
						<Badge>{c.label}</Badge>
						<Button
							size="icon"
							variant="muted"
							aria-label={dark ? 'Giao diện sáng' : 'Giao diện tối'}
							onClick={onTheme}
						>
							{dark ? <Sun /> : <Moon />}
						</Button>
					</div>
					<nav className="flex gap-2 overflow-x-auto [scrollbar-width:none]">
						{c.nav.map((x, i) => (
							<Button key={x} asChild size="sm" variant={i ? 'muted' : 'default'}>
								<a className="whitespace-nowrap" href={'#' + anchors[i]}>
									{x}
								</a>
							</Button>
						))}
					</nav>
				</div>
			</header>
			<main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-5 sm:gap-7 sm:p-6 lg:gap-10 lg:p-8">
				<section id="kiu" className="grid gap-3 lg:grid-cols-3">
					{mobile && <h2 className="type-h3">1. Vở Ô Li & Kiu (390px)</h2>}
					<div
						className={
							'oli-margin relative flex items-center gap-4 rounded-container border border-border-control p-4 pl-12 sm:rounded-(--radius-hero) sm:p-6 sm:pl-16 lg:col-span-2 ' +
							(dark ? 'oli-dark' : 'oli-airy')
						}
					>
						<div className="grid gap-3">
							<Badge>
								{mobile
									? 'Lề đỏ & Ô li'
									: wide
										? 'Vở Ô Li Tối · #1E323B / #2B4A57'
										: 'Vở Ô Li 20px / 100px'}
							</Badge>
							<h2 className={mobile ? 'type-h3' : 'type-h2'}>{c.titleHero}</h2>
							<p className="type-small">{c.body}</p>
							<div className="flex flex-wrap gap-2">
								{c.buttons.map((label, i) => (
									<Button
										key={label}
										size={mobile ? 'sm' : 'default'}
										variant={i ? 'outline' : 'default'}
										asChild
									>
										<a href="#cards">{label}</a>
									</Button>
								))}
							</div>
						</div>
						<img
							className="absolute top-2 right-2 size-12 sm:static sm:size-36"
							src={poses[4]}
							alt="Kiu"
						/>
					</div>
					{wide && (
						<Card layout="panel">
							<h2 className="type-h3">Bảng màu Dark Mode</h2>
							{[
								'background-default',
								'surface-default',
								'brand-default',
								'grid-major',
							].map((x) => (
								<div key={x} className="flex items-center gap-3 type-small">
									<span
										className="size-7 rounded-sm border"
										style={{ backgroundColor: 'var(--' + x + ')' }}
									/>
									{x}
								</div>
							))}
						</Card>
					)}
				</section>
				<section id="cards" className="grid gap-3">
					<h2 className="type-h3">
						2.{' '}
						{mobile
							? 'Thẻ xếp dọc (Stacked Cards)'
							: wide
								? 'Thẻ nội dung & Chỉ số (Dark Surface)'
								: 'Lưới thẻ 2 cột (Tablet Grid)'}
					</h2>
					<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{c.cards.map(([name, count, title, body, rating, cta]) => (
							<Card
								key={title}
								layout="panel"
								density="compact"
								className="p-4 lg:p-5"
							>
								<div className="flex items-center justify-between type-caption">
									<Badge>{name}</Badge>
									{count}
								</div>
								<strong>{title}</strong>
								<p className="type-small text-text-subtle">{body}</p>
								<div className="mt-auto flex items-center justify-between type-caption">
									{rating}
									<Button size="sm">{cta}</Button>
								</div>
							</Card>
						))}
						{wide && (
							<Card layout="panel">
								<strong>Tiến độ tuần này</strong>
								<p className="type-h1">92%</p>
								<Progress value={92} />
								Đã hoàn thành 11/12 mục tiêu học tập.
							</Card>
						)}
						{mobile && (
							<div className="grid grid-cols-2 gap-3">
								{['Đã hoàn thành', 'Độ chính xác'].map((x, i) => (
									<Card layout="row" key={x}>
										<div className="type-small">
											{x}
											<p className="type-h3">{i ? '88%' : '14 bài'}</p>
										</div>
									</Card>
								))}
							</div>
						)}
					</div>
				</section>
				<SearchSamples key={mode} mode={mode} />
				<OverlaySamples mode={mode} />
			</main>
		</div>
	);
}
