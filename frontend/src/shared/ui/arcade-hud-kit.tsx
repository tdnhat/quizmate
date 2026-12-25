import { Coins, Flame, Heart, Pause, Play, Star, Timer, Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { formatDuration } from '@/shared/lib/format';

export interface ArcadeHudBarProps {
	hearts: number;
	maxHearts?: number;
	combo: number;
	remainingSeconds: number;
	stars: number;
	coins: number;
	muted: boolean;
	paused: boolean;
	onToggleMute: () => void;
	onTogglePause: () => void;
	className?: string;
}

/** Stitch DESIGN.md §6.9: Web-Game HUD kit for Arcade stages (04.01–04.18). */
export function ArcadeHudBar({
	hearts,
	maxHearts = 3,
	combo,
	remainingSeconds,
	stars,
	coins,
	muted,
	paused,
	onToggleMute,
	onTogglePause,
	className,
}: ArcadeHudBarProps) {
	return (
		<div
			className={cn(
				'arcade-stage flex flex-wrap items-center justify-between gap-3 rounded-md border border-arcade-glow/25 px-4 py-3 text-white',
				className,
			)}
		>
			<div className="flex flex-wrap items-center gap-3">
				<div className="inline-flex items-center gap-1" aria-label={`Mạng còn lại: ${hearts}/${maxHearts}`}>
					{Array.from({ length: maxHearts }).map((_, idx) => (
						<Heart
							key={idx}
							className={cn(
								'size-5',
								idx < hearts ? 'fill-arcade-heart text-arcade-heart' : 'text-white/25',
							)}
							aria-hidden="true"
						/>
					))}
				</div>
				<span className="inline-flex items-center gap-1 rounded-full bg-arcade-glow/15 px-2.5 py-1 text-xs font-bold text-arcade-glow type-numeric">
					<Flame className="size-3.5" aria-hidden="true" />
					Combo ×{combo}
				</span>
				<span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-white type-numeric">
					<Timer className="size-3.5 text-arcade-glow" aria-hidden="true" />
					{formatDuration(remainingSeconds)}
				</span>
			</div>
			<div className="flex flex-wrap items-center gap-2">
				<span className="inline-flex items-center gap-1 rounded-full bg-arcade-star/20 px-2.5 py-1 text-xs font-bold text-arcade-star type-numeric">
					<Star className="size-3.5 fill-arcade-star" aria-hidden="true" />
					{stars}/3
				</span>
				<span className="inline-flex items-center gap-1 rounded-full bg-arcade-coin/20 px-2.5 py-1 text-xs font-bold text-arcade-coin type-numeric">
					<Coins className="size-3.5" aria-hidden="true" />
					{coins}
				</span>
				<button
					type="button"
					onClick={onToggleMute}
					aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
					className="inline-flex size-10 items-center justify-center rounded-control border border-white/20 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
				>
					{muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
				</button>
				<button
					type="button"
					onClick={onTogglePause}
					aria-label={paused ? 'Tiếp tục màn chơi' : 'Tạm dừng màn chơi'}
					className="inline-flex size-10 items-center justify-center rounded-control border border-white/20 bg-white/10 text-white hover:bg-white/20 cursor-pointer"
				>
					{paused ? <Play className="size-4" /> : <Pause className="size-4" />}
				</button>
			</div>
		</div>
	);
}
