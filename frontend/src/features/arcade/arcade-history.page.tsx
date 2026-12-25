import { ArrowLeft, Award, History } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatLocalDateTime } from '@/shared/lib/format';
import { ARCADE_BADGES, useArcadeHistoryQuery } from './arcade-adapter';

/** 04.13–04.15: Arcade Badge Cabinet & Match History. */
export default function ArcadeHistoryPage() {
	const { data: history = [] } = useArcadeHistoryQuery();

	const total = history.reduce((sum, item) => sum + item.total, 0);
	const correct = history.reduce((sum, item) => sum + item.firstCorrect, 0);

	return (
		<div className="space-y-6 rounded-xl bg-arcade-stage-deep p-5 text-white lg:bg-transparent lg:p-0 lg:text-text-default">
			<div className="arcade-stage flex flex-wrap items-center gap-3 rounded-xl p-6">
				<Link
					to={APP_ROUTES.arcade}
					className="inline-flex size-10 items-center justify-center rounded-control border border-white/20 bg-white/10 text-white hover:bg-white/20"
					aria-label="Quay lại Sảnh Arcade"
				>
					<ArrowLeft className="size-5" />
				</Link>
				<div>
					<h1 className="type-h1 text-white">Thành tích & Lịch sử</h1>
					<p className="text-sm text-white/70">Tủ huy hiệu và các trận đã chơi</p>
				</div>
				<div className="grid w-full grid-cols-3 gap-2 text-sm text-white lg:ml-auto lg:w-auto">
					{[
						['Trận đấu', history.length], ['Số câu', total],
						['Đúng lần đầu', total ? Math.round(correct * 100 / total) + '%' : '—'],
					].map(([label, value]) => (
						<div key={label} className="rounded-xl bg-white/10 p-3">
							<strong className="block text-xl text-arcade-star">{value}</strong>{label}
						</div>
					))}
				</div>
			</div>

			{/* Badges */}
			<section className="space-y-3">
				<div className="flex items-center gap-2">
					<Award className="size-5 text-arcade-star" aria-hidden="true" />
					<h2 className="type-h2 text-white lg:text-text-default">Tủ huy hiệu</h2>
				</div>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
					{ARCADE_BADGES.map((badge) => (
						<div
							key={badge.slug}
							className={cn(
								'flex items-start gap-3 rounded-xl border p-3 lg:flex-col lg:items-center lg:text-center',
								badge.unlocked
									? 'border-arcade-star/40 bg-arcade-star/10'
									: 'border-white/15 bg-white/5 lg:border-border-subtle lg:bg-surface-default opacity-80',
							)}
						>
							<span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-arcade-star">
								<Award className="size-5" aria-hidden="true" />
							</span>
							<div className="min-w-0">
								<p className="font-bold text-sm text-white lg:text-text-default">{badge.title}</p>
								<p className="mt-0.5 text-xs text-white/70 lg:text-text-subtle">{badge.condition}</p>
							</div>
						</div>
					))}
				</div>
			</section>

			{/* Match History */}
			<section className="space-y-3">
				<div className="flex items-center gap-2">
					<History className="size-5 text-arcade-glow" aria-hidden="true" />
					<h2 className="type-h2 text-white lg:text-text-default">Lịch sử trận đấu</h2>
				</div>
				{history.length > 0 ? (
					<div className="divide-y divide-white/10 lg:divide-border-subtle rounded-xl border border-white/15 bg-white/5 lg:border-border-subtle lg:bg-surface-default">
						{history.map((item) => (
							<div key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 text-sm">
								<div>
									<p className="font-semibold text-white lg:text-text-default">Màn chơi Arcade</p>
									<p className="text-xs text-white/65 lg:text-text-muted">{formatLocalDateTime(item.finishedAt)}</p>
								</div>
								<span className="type-numeric font-bold text-arcade-star lg:ml-auto lg:text-brand-strong">{item.firstCorrect}/{item.total} đúng lần đầu</span>
								<Link className="font-semibold text-arcade-glow lg:ml-6 lg:text-brand-strong" to={APP_ROUTES.arcadeSummary(item.id)}>Chi tiết</Link>
							</div>
						))}
					</div>
				) : (
					<div className="rounded-xl border border-white/15 bg-white/5 lg:border-border-subtle lg:bg-surface-default p-8 text-center text-sm text-white/70 lg:text-text-subtle">
						Bạn chưa chơi trận nào. Hãy quay về sảnh Arcade để bắt đầu thử thách đầu tiên!
					</div>
				)}
			</section>
		</div>
	);
}
