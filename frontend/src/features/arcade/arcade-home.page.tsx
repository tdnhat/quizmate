import { Coins, Compass, Flame, Gamepad2, Star, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { useSession } from '@/shared/auth/use-session';
import { Button } from '@/shared/ui';
import { ARCADE_MINI_GAMES, useArcadeHistoryQuery, useArcadeTopicsQuery } from './arcade-adapter';

/** 04.01–04.03: Standalone Ocean Dark Web-Game Arcade Hub. */
export default function ArcadeHomePage() {
	const { user } = useSession();
	const { data: topics = [] } = useArcadeTopicsQuery();
	const { data: history = [] } = useArcadeHistoryQuery();

	const totalStars = history.reduce((sum, item) => sum + (item.starsEarned ?? 0), 0);
	const bestScore = history.reduce((max, item) => Math.max(max, item.score ?? 0), 0);

	return (
		<div className="arcade-stage -mx-4 -my-5 space-y-6 rounded-none px-4 py-6 text-white md:mx-0 md:my-0 md:rounded-xl md:p-7">
			{/* Player Profile Hero */}
			<div className="flex flex-col gap-4 rounded-xl border border-arcade-glow/25 bg-white/5 p-5 sm:flex-row sm:items-center sm:justify-between">
				<div className="space-y-1">
					<span className="inline-flex items-center gap-1.5 rounded-full bg-arcade-glow/20 px-3 py-1 text-xs font-bold text-arcade-glow">
						<Gamepad2 className="size-3.5" aria-hidden="true" />
						Sảnh Game Arcade
					</span>
					<h1 className="type-h1 text-white">Xin chào, {user?.displayName ?? 'Người chơi'}!</h1>
					<p className="text-sm text-white/75">
						Chinh phục 4 mini-game độc lập và săn rương thưởng trên Đảo Kho Báu.
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-3">
					<span className="inline-flex items-center gap-1.5 rounded-full bg-arcade-star/20 px-3 py-1.5 type-numeric text-sm font-bold text-arcade-star">
						<Star className="size-4 fill-arcade-star" aria-hidden="true" />
						{totalStars} sao
					</span>
					<span className="inline-flex items-center gap-1.5 rounded-full bg-arcade-coin/20 px-3 py-1.5 type-numeric text-sm font-bold text-arcade-coin">
						<Coins className="size-4" aria-hidden="true" />
						{bestScore} điểm kỷ lục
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
					<h2 className="type-h2 text-white">Danh mục Mini-Game</h2>
					<Link to={APP_ROUTES.arcadeHistory} className="text-sm font-semibold text-arcade-glow hover:underline">
						Thành tích & lịch sử
					</Link>
				</div>
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
					{ARCADE_MINI_GAMES.map((game, idx) => {
						const topicId = topics[idx]?.id ?? game.topicIdHint;
						return (
							<Link
								key={game.slug}
								to={APP_ROUTES.arcadeTopic(topicId)}
								className="group flex flex-col gap-3 rounded-xl border border-arcade-glow/20 bg-white/5 p-5 transition-all hover:border-arcade-glow/60 hover:bg-white/10"
							>
								<div className="flex items-center justify-between">
									<span className="rounded-full bg-arcade-glow/15 px-2.5 py-0.5 text-[11px] font-bold text-arcade-glow">
										{game.mechanic}
									</span>
									<span className="type-numeric text-xs text-white/65">{game.stageCount} ải</span>
								</div>
								<h3 className="font-display text-base font-bold text-white">{game.title}</h3>
								<p className="flex-1 text-xs leading-relaxed text-white/75">{game.description}</p>
								<span className="inline-flex items-center gap-1 text-xs font-bold text-arcade-star">
									<Flame className="size-3.5" aria-hidden="true" />
									Vào chọn ải →
								</span>
							</Link>
						);
					})}
				</div>
			</section>

			{/* Weekly Leaderboard Card */}
			<section className="rounded-xl border border-white/15 bg-white/5 p-5">
				<div className="flex items-center gap-2">
					<Trophy className="size-5 text-arcade-star" aria-hidden="true" />
					<h2 className="type-h3 text-white">Bảng xếp hạng tuần</h2>
				</div>
				{history.length > 0 ? (
					<div className="mt-3 divide-y divide-white/10">
						{history.slice(0, 5).map((item, idx) => (
							<div key={item.id} className="flex items-center justify-between py-2.5 text-sm">
								<span className="text-white/90">
									<strong className="type-numeric mr-2 text-arcade-glow">#{idx + 1}</strong>
									{item.topicName ?? 'Màn chơi Arcade'}
								</span>
								<span className="type-numeric font-bold text-arcade-star">{item.score} điểm</span>
							</div>
						))}
					</div>
				) : (
					<p className="mt-3 text-sm text-white/70">
						Hãy hoàn thành ải đầu tiên để ghi tên lên bảng xếp hạng tuần!
					</p>
				)}
			</section>
		</div>
	);
}
