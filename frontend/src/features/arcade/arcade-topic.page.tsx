import { ArrowLeft, Play, Star } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui';
import {
	ARCADE_MINI_GAMES,
	useArcadeTopicDetailQuery,
	useCreateArcadeSessionMutation,
} from './arcade-adapter';

/** 04.04–04.06: Mini-Game Stage Picker with horizontal switcher strip. */
export default function ArcadeTopicPage() {
	const { topicId } = useParams();
	const navigate = useNavigate();
	const { data: topic } = useArcadeTopicDetailQuery(topicId);
	const createSession = useCreateArcadeSessionMutation();

	const stageCount = topic?.stageCount ?? 5;
	const stages = Array.from({ length: stageCount }).map((_, idx) => ({
		no: idx + 1,
		title: `Ải ${idx + 1}`,
		stars: idx === 0 ? 3 : idx === 1 ? 2 : 0,
		unlocked: idx <= 2,
	}));

	const handlePlay = () => {
		const numericId = Number(topicId) || 1;
		createSession.mutate(numericId, {
			onSuccess: (sessionId) => navigate(APP_ROUTES.arcadeSession(sessionId)),
			onError: () => navigate(APP_ROUTES.arcadeSession(numericId)),
		});
	};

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
					<h1 className="type-h1 text-white">{topic?.name ?? 'Sảnh Mini-Game & Chọn ải'}</h1>
					<p className="text-sm text-white/70">Chọn ải để thu thập đủ 3 sao vàng</p>
				</div>
			</div>

			{/* Horizontal Mini-Game Switcher */}
			<div className="flex gap-2 overflow-x-auto pb-1">
				{ARCADE_MINI_GAMES.map((game) => (
					<Link
						key={game.slug}
						to={APP_ROUTES.arcadeTopic(game.topicIdHint)}
						className={cn(
							'min-h-[40px] shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition-colors',
							String(game.topicIdHint) === topicId
								? 'border-arcade-glow bg-arcade-glow/20 text-arcade-glow'
								: 'border-white/20 bg-white/5 text-white/80 hover:bg-white/15',
						)}
					>
						{game.title}
					</Link>
				))}
			</div>

			{/* Stage Cards */}
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{stages.map((stage) => (
					<div
						key={stage.no}
						className={cn(
							'flex flex-col gap-3 rounded-xl border p-5',
							stage.unlocked
								? 'border-arcade-glow/25 bg-white/5'
								: 'border-white/10 bg-white/[0.02] opacity-60',
						)}
					>
						<div className="flex items-center justify-between">
							<span className="font-display text-lg font-extrabold text-white">{stage.title}</span>
							<div className="flex items-center gap-0.5">
								{[1, 2, 3].map((s) => (
									<Star
										key={s}
										className={cn(
											'size-4',
											s <= stage.stars ? 'fill-arcade-star text-arcade-star' : 'text-white/25',
										)}
										aria-hidden="true"
									/>
								))}
							</div>
						</div>
						<Button
							variant="arcade"
							disabled={!stage.unlocked}
							isLoading={createSession.isPending}
							onClick={handlePlay}
						>
							<Play className="size-4" aria-hidden="true" />
							<span>{stage.unlocked ? 'Bắt đầu ải' : 'Chưa mở khóa'}</span>
						</Button>
					</div>
				))}
			</div>
		</div>
	);
}
