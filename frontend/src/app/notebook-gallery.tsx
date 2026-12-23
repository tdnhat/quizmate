import { poses as artwork } from '@/shared/brand/notebook';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Badge } from '@/shared/ui/badge';
import { Progress } from '@/shared/ui/progress';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/shared/ui/table';
const poses = [
	['Kiu ghi chép', 'Soạn bài & sổ tay'],
	['Kiu giải bài', 'Gia sư AI gợi ý'],
	['Kiu tô sáng', 'Chấm & xem đáp án'],
	['Kiu chúc mừng', 'Tổng kết & đạt mốc'],
	['Kiu hướng dẫn', 'Trạng thái trống & mẹo'],
] as const;
const specs = [
	['grid-minor', '#D9ECF4', '#1E323B', '1px · 0.35–0.65'],
	['grid-major (5×5)', '#A9D5E6', '#2B4A57', '1px · 0.50–0.85'],
	['grid-margin', '#E89B9B', '#6E3B42', '1.5px · 0.45–0.55'],
	['oli-cell-sm / md / lg', '16 / 20 / 24px', '16 / 20 / 24px', '5 ô = 80/100/120px'],
	['doodle-cyan / amber', '#0E7490 / #D97706', '#81D1F0 / #FFB86F', '2–2.5px nét tay'],
];
export function NotebookGallery() {
	return (
		<section id="kiu" className="flex min-w-0 flex-col gap-6">
			<div className="flex items-center justify-between gap-4">
				<div className="grid gap-1">
					<Badge>Nhận diện thương hiệu cốt lõi</Badge>
					<h2 className="type-h2">
						Linh vật Kiu & Giấy{' '}
						<span className="relative inline-block">
							Vở Ô Li
							<svg
								aria-hidden="true"
								viewBox="0 0 100 9"
								className="absolute -bottom-1 w-full fill-none stroke-(--doodle-amber)"
							>
								<path d="M2 7 Q46 0 98 4" strokeWidth="2.5" strokeLinecap="round" />
							</svg>
						</span>{' '}
						Việt Nam
					</h2>
					<p className="type-small text-text-subtle">
						Lưới ô vuông đều đặn sắc Cyan dịu kết hợp cùng nét gạch chân, khoanh tròn
						viết tay và linh vật Kiu.
					</p>
				</div>
				<img
					src={artwork[0]}
					className="size-16 rounded-control border border-border-control"
					alt="Tạo hình gốc linh vật Kiu"
				/>
			</div>
			<Card layout="panel">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div>
						<h3 className="type-h3">5 Tư thế của Kiu trên nền Vở Ô Li</h3>
						<p className="mt-1 type-small text-text-subtle">
							Giữ nguyên tạo hình thân tròn xanh lá dịu, mầm cây 2 lá, ánh sáng hổ
							phách ấm và nụ cười thân thiện.
						</p>
					</div>
					<Badge>density-airy · 20px</Badge>
				</div>
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
					{poses.map(([title, caption], i) => (
						<div
							key={title}
							className="oli-airy flex flex-col items-center gap-3 rounded-(--radius-overlay) border border-border-control p-4 text-center"
						>
							<img src={artwork[i]} alt="" className="size-20" />
							<div>
								<p className="text-sm font-semibold">
									{i + 1}. {title}
								</p>
								<p className="mt-1 type-small text-text-subtle">{caption}</p>
							</div>
						</div>
					))}
				</div>
			</Card>
			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				{[
					[
						'oli-airy oli-margin pl-14',
						'Pattern-only · Lề vở',
						'Lưới 20px + đường lề đỏ dịu',
					],
					['oli-whisper', 'density-whisper · 24px', 'Tiến độ tuần'],
					['oli-studio', 'density-studio · 16px', 'Khối câu hỏi'],
					['oli-dark', 'Dark Ô Li · #1E323B', 'Chế độ ban đêm'],
				].map(([style, title, description], i) => (
					<div
						key={title}
						className={
							'flex min-h-44 flex-col justify-between gap-4 rounded-container border border-border-control p-5 ' +
							style
						}
					>
						<code className="text-xs">{title}</code>
						<div className="grid gap-3">
							<strong>{description}</strong>
							{i === 1 && <Progress value={68} />}
							{i === 2 && <Badge>Xuất bản</Badge>}
							{i === 3 && (
								<span className="type-small">Dịu mắt, giữ nét ô li 5×5</span>
							)}
						</div>
					</div>
				))}
			</div>
			<div className="grid gap-6 lg:grid-cols-12">
				<Card layout="panel" className="lg:col-span-7">
					<h3 className="type-h3">Bảng Token Vở Ô Li & Ghi Chú</h3>
					<Table scrollLabel="Token vở ô li">
						<TableHeader>
							<TableRow>
								{['Token', 'Sáng (Light)', 'Tối (Dark)', 'Tỉ lệ / Độ mờ'].map(
									(x) => (
										<TableHead key={x}>{x}</TableHead>
									),
								)}
							</TableRow>
						</TableHeader>
						<TableBody>
							{specs.map((row) => (
								<TableRow key={row[0]}>
									{row.map((x, j) => (
										<TableCell key={j}>
											<code className="text-xs">{x}</code>
										</TableCell>
									))}
								</TableRow>
							))}
						</TableBody>
					</Table>
				</Card>
				<Card layout="panel" className="lg:col-span-5">
					<h3 className="type-h3">Nên dùng & Cần tránh</h3>
					<div className="grid gap-2 rounded-control bg-success-subtle p-4 type-small text-(--success-on-subtle)">
						<strong>Nên dùng (Do)</strong>Lề trang, nền Hero, banner chào mừng, bìa bộ
						đề, thẻ tiến độ, Studio Canvas, vùng ngoài không gian làm bài.
					</div>
					<div className="grid gap-2 rounded-control bg-danger-subtle p-4 type-small text-danger-hover">
						<strong>Cần tránh (Don't)</strong>Không đặt lưới ô li sau bảng dữ liệu dày
						đặc, đoạn văn bản dài, thân câu hỏi dài, ô nhập biểu mẫu hoặc nội dung cần
						tập trung.
					</div>
				</Card>
			</div>
		</section>
	);
}
export function ResponsiveGallery() {
	return (
		<section id="responsive" className="flex flex-col gap-6">
			<h2 className="type-h2">7. Tương thích đa màn hình (1440 / 768 / 390) & Chế độ Tối</h2>
			<div className="grid items-start gap-6 lg:grid-cols-12">
				<div className="grid gap-4 lg:col-span-7">
					{['Desktop 1440px · Lưới 12 cột + Lề vở ô li', 'Tablet 768px · Lưới 2 cột'].map(
						(x, i) => (
							<div
								key={x}
								className={
									'grid gap-3 rounded-container border border-border-control p-5 type-caption ' +
									(i ? 'oli-whisper' : 'oli-airy')
								}
							>
								<div className="flex justify-between gap-2">
									{x}
									<code>{i ? '768 × 1024' : '1440 × 900'}</code>
								</div>
								<div
									className={'grid gap-3 ' + (i ? 'grid-cols-2' : 'grid-cols-3')}
								>
									{(i
										? ['Thẻ 1', 'Thẻ 2']
										: ['Sidebar / Nav', 'Nội dung chính sạch sẽ']
									).map((label, j) => (
										<div
											key={label}
											className={
												'rounded-control border border-border-control bg-surface-default p-3 ' +
												(!i && j ? 'col-span-2' : '')
											}
										>
											{label}
										</div>
									))}
								</div>
							</div>
						),
					)}
				</div>
				<div className="grid gap-4 sm:grid-cols-2 lg:col-span-5">
					{['Mobile 390px', 'Dark Mode'].map((label, i) => (
						<div
							key={label}
							className={
								'flex flex-col gap-4 rounded-(--radius-hero) border border-border-control p-4 ' +
								(i ? 'oli-dark' : 'oli-airy')
							}
						>
							<code className="text-xs">{label}</code>
							<strong>Chào Minh Anh!</strong>
							<Button size="compact">Bắt đầu ôn tập</Button>
						</div>
					))}
				</div>
			</div>
		</section>
	);
}
