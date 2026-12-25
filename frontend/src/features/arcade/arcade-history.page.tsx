import { ArrowLeft, Award, History } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/shared/lib/cn';
import { formatLocalDateTime } from '@/shared/lib/format';
import { ARCADE_BADGES, useArcadeHistoryQuery } from './arcade-adapter';

/** 04.13–04.15: Arcade Badge Cabinet & Match History. */
export default function ArcadeHistoryPage() {
	const { data: history = [] } = useArcadeHistoryQuery();

	return (
		<div className="arcade-stage -mx-4 -my-5 space-y-6 px-4 py-6 text-white md:mx-0 md:my-0 md:rounded-xl md:p-7">
			<div className="flex items-center gap-3">
				<Link
					to={APP_ROUTES.arcade}
					className="inline-flex size-10 items-center justify-center rounded-control border border-white/20 bg-white/10 text-white hover:bg-white/20"
					aria-label="Quay lại Sảnh Arcade"
				>
					<ArrowLeft className="size-5" />
				</Link>
				<div>
					<h1 className="type-h1 text-white">Thành tích & Lịch sử</h1>
					<p className="text-sm text-white/70">Tủ huy hiệu và các trận đã chơi của Người chơi</p>
				</div>
			</div>

			{/* Badges */}
			<section className="space-y-3">
				<div className="flex items-center gap-2">
					<Award className="size-5 text-arcade-star" aria-hidden="true" />
					<h2 className="type-h2 text-white">Tủ huy hiệu</h2>
				</div>
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{ARCADE_BADGES.map((badge) => (
						<div
							key={badge.slug}
							className={cn(
								'flex items-start gap-3 rounded-xl border p-4',
								badge.unlocked
									? 'border-arcade-star/40 bg-arcade-star/10'
									: 'border-white/15 bg-white/5 opacity-80',
							)}
						>
							<span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-arcade-star">
								<Award className="size-5" aria-hidden="true" />
							</span>
							<div className="min-w-0">
								<p className="font-bold text-sm text-white">{badge.title}</p>
								<p className="mt-0.5 text-xs text-white/70">{badge.condition}</p>
							</div>
						</div>
					))}
				</div>
			</section>

			{/* Match History */}
			<section className="space-y-3">
				<div className="flex items-center gap-2">
					<History className="size-5 text-arcade-glow" aria-hidden="true" />
					<h2 className="type-h2 text-white">Lịch sử trận đấu</h2>
				</div>
				{history.length > 0 ? (
					<div className="divide-y divide-white/10 rounded-xl border border-white/15 bg-white/5">
						{history.map((item) => (
							<div key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 text-sm">
								<div>
									<p className="font-semibold text-white">Màn chơi Arcade</p>
									<p className="text-xs text-white/65">{formatLocalDateTime(item.finishedAt)}</p>
								</div>
								<span className="type-numeric font-bold text-arcade-star">{item.firstCorrect}/{item.total} đúng lần đầu</span>
							</div>
						))}
					</div>
				) : (
					<div className="rounded-xl border border-white/15 bg-white/5 p-8 text-center text-sm text-white/70">
						Bạn chưa chơi trận nào. Hãy quay về sảnh Arcade để bắt đầu thử thách đầu tiên!
					</div>
				)}
			</section>
		</div>
	);
}
