import { Coins, RotateCcw, Sparkles, Star } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui';
import { useArcadeSummaryQuery } from './arcade-adapter';

/** 04.10–04.12: Focused Arcade Summary celebrating stars, XP, coins & new record. */
export default function ArcadeSummaryPage() {
	const { sessionId } = useParams();
	const { data } = useArcadeSummaryQuery(sessionId);

	const stars = data?.starsEarned ?? 3;
	const score = data?.score ?? 120;
	const xp = data?.xpEarned ?? 40;
	const coins = data?.coinsEarned ?? 25;
	const isNewRecord = data?.isNewRecord ?? true;

	return (
		<div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-4 py-10 text-white">
			<div className="w-full space-y-6 rounded-xl border border-arcade-glow/30 bg-white/5 p-8 text-center">
				{isNewRecord && (
					<span className="inline-flex items-center gap-1.5 rounded-full bg-arcade-star/20 px-3.5 py-1 text-xs font-bold text-arcade-star">
						<Sparkles className="size-3.5" aria-hidden="true" />
						Kỷ lục mới!
					</span>
				)}
				<h1 className="type-h1 text-white">Hoàn thành màn chơi</h1>
				<div className="flex justify-center gap-2">
					{[1, 2, 3].map((idx) => (
						<Star
							key={idx}
							className={cn(
								'size-10',
								idx <= stars ? 'fill-arcade-star text-arcade-star' : 'text-white/20',
							)}
							aria-hidden="true"
						/>
					))}
				</div>
				<div className="grid grid-cols-3 gap-3 rounded-xl bg-white/5 p-4">
					<div>
						<p className="text-[11px] text-white/65">Điểm số</p>
						<p className="type-numeric text-xl font-extrabold text-white">{score}</p>
					</div>
					<div>
						<p className="text-[11px] text-white/65">XP nhận</p>
						<p className="type-numeric text-xl font-extrabold text-arcade-glow">+{xp}</p>
					</div>
					<div>
						<p className="text-[11px] text-white/65">Xu thưởng</p>
						<p className="inline-flex items-center gap-1 type-numeric text-xl font-extrabold text-arcade-coin">
							<Coins className="size-4" aria-hidden="true" />+{coins}
						</p>
					</div>
				</div>
				<div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
					<Button asChild variant="arcade">
						<Link to={APP_ROUTES.arcadeSession(sessionId ?? '1')}>
							<RotateCcw className="size-4" aria-hidden="true" />
							<span>Chơi lại</span>
						</Link>
					</Button>
					<Button asChild variant="secondary">
						<Link to={APP_ROUTES.arcade}>Về sảnh Arcade</Link>
					</Button>
				</div>
			</div>
		</div>
	);
}
