import { Coins, Compass, Flame, Gamepad2, Star, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { PageTopbar } from '@/layouts/app-shell';
import { Button } from '@/shared/ui';
import { useArcadeHistoryQuery, useArcadeTopicsQuery } from './arcade-adapter';

/** 04.01–04.03: Arcade hub with a light desktop shell and ocean stage. */
export default function ArcadeHomePage() {
	const { data: topics = [] } = useArcadeTopicsQuery();
	const { data: history = [] } = useArcadeHistoryQuery();

	const firstCorrect = history.reduce((sum, item) => sum + item.firstCorrect, 0);
	const corrected = history.reduce((sum, item) => sum + item.corrected, 0);

	return (
		<div className="space-y-6 rounded-hero bg-arcade-stage-deep p-5 text-white shadow-card md:p-7 lg:bg-transparent lg:p-0 lg:text-text-default lg:shadow-none">
			<PageTopbar items={[{ label: 'Trang chủ', to: APP_ROUTES.home }, { label: 'Arcade' }]} />
			{/* Player Profile Hero */}
			<div className="arcade-stage grid gap-5 rounded-hero border border-arcade-glow/25 p-5 shadow-card sm:grid-cols-3 sm:p-7">
				<div className="space-y-3 sm:col-span-2">
					<span className="inline-flex items-center gap-1.5 rounded-full bg-arcade-glow/20 px-3 py-1 text-xs font-bold text-arcade-glow">
						<Gamepad2 className="size-3.5" aria-hidden="true" />
						Sảnh Game Arcade
					</span>
					<h1 className="type-h1 text-white">Đảo Kho Báu</h1>
					<p className="text-sm text-white/75">
						Chinh phục các thử thách theo chủ đề và săn rương thưởng trên Đảo Kho Báu.
					</p>
				</div>
				<img src="/light-cyan/arcade-islands.svg" alt="" className="row-span-2 hidden w-full self-center rounded-md bg-black/25 sm:block" />
				<div className="flex flex-wrap items-center gap-3 sm:col-span-2">
					<span className="inline-flex items-center gap-1.5 rounded-full bg-arcade-star/20 px-3 py-1.5 type-numeric text-sm font-bold text-arcade-star">
						<Star className="size-4 fill-arcade-star" aria-hidden="true" />
						{firstCorrect} câu đúng lần đầu gần đây
					</span>
					<span className="inline-flex items-center gap-1.5 rounded-full bg-arcade-coin/20 px-3 py-1.5 type-numeric text-sm font-bold text-arcade-coin">
						<Coins className="size-4" aria-hidden="true" />
						{corrected} câu đã sửa gần đây
					</span>
					<Button asChild variant="arcade">
						<Link to={APP_ROUTES.treasureIsland}>
							<Compass className="size-4" aria-hidden="true" />
							<span>Đảo Kho Báu</span>
						</Link>
					</Button>
				</div>
			</div>

			{/* 4 Mini-Game Cards */}
			<section className="space-y-3">
				<div className="flex items-center justify-between gap-2">
					<h2 className="type-h2 text-white lg:text-text-default">Kho mini-game độc lập</h2>
					<Link to={APP_ROUTES.arcadeHistory} className="text-sm font-semibold text-arcade-glow hover:underline lg:text-brand-strong">
						Thành tích & lịch sử
					</Link>
				</div>
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2">
					{topics.map((game, index) => {
						const topicId = game.id;
						return (
							<Link
								key={game.id}
								to={APP_ROUTES.arcadeTopic(topicId)}
								className="group overflow-hidden rounded-container border border-arcade-glow/20 bg-white/5 shadow-card transition-all hover:border-arcade-glow/60 lg:border-border-subtle lg:bg-surface-default lg:hover:border-brand-default lg:hover:shadow-card-hover"
							>
								<div className={index % 2 === 0 ? 'space-y-2 bg-linear-to-br from-arcade-stage-deep to-brand-strong p-5' : 'space-y-2 bg-linear-to-br from-arcade-stage-mid to-brand-default p-5'}>
								<div className="flex items-center justify-between">
									<span className="rounded-full bg-arcade-glow/15 px-2.5 py-0.5 text-[11px] font-bold text-arcade-glow">
										{game.grade}
									</span>
									<span className="type-numeric text-xs text-white/65">{game.challengeCount} thử thách</span>
								</div>
								<h3 className="font-display text-base font-bold text-white">{game.name}</h3>
								<p className="flex-1 text-xs leading-relaxed text-white/75">{game.subject}</p>
								</div>
								<span className="m-4 inline-flex items-center gap-1 text-sm font-bold text-arcade-star lg:text-brand-strong">
									<Flame className="size-3.5" aria-hidden="true" />
									{game.activeSessionId ? 'Tiếp tục' : 'Vào chơi'} →
								</span>
							</Link>
						);
					})}
				</div>
			</section>

			{/* Recent sessions */}
			<section className="rounded-container border border-white/15 bg-white/5 p-5 shadow-card lg:border-border-subtle lg:bg-surface-default">
				<div className="flex items-center gap-2">
					<Trophy className="size-5 text-arcade-star" aria-hidden="true" />
					<h2 className="type-h3 text-white lg:text-text-default">Các lượt chơi gần đây</h2>
				</div>
				{history.length > 0 ? (
					<div className="mt-3 divide-y divide-white/10 lg:divide-border-subtle">
						{history.slice(0, 5).map((item, idx) => (
							<div key={item.id} className="flex items-center justify-between py-2.5 text-sm">
								<span className="text-white/90 lg:text-text-default">
									<strong className="type-numeric mr-2 text-arcade-glow lg:text-brand-strong">#{idx + 1}</strong>
									Màn chơi Arcade
								</span>
								<span className="type-numeric font-bold text-arcade-star lg:text-brand-strong">{item.firstCorrect}/{item.total} đúng lần đầu</span>
							</div>
						))}
					</div>
				) : (
					<p className="mt-3 text-sm text-white/70 lg:text-text-subtle">
						Hãy hoàn thành ải đầu tiên để ghi tên lên bảng xếp hạng tuần!
					</p>
				)}
			</section>
		</div>
	);
}
