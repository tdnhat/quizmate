import { ArrowLeft, Play } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui';
import {
	useArcadeTopicsQuery,
	useArcadeTopicDetailQuery,
	useCreateArcadeSessionMutation,
} from './arcade-adapter';

/** 04.04–04.06: Mini-Game Stage Picker with horizontal switcher strip. */
export default function ArcadeTopicPage() {
	const { topicId } = useParams();
	const navigate = useNavigate();
	const { data: topic } = useArcadeTopicDetailQuery(topicId);
	const createSession = useCreateArcadeSessionMutation();

	const { data: topics = [] } = useArcadeTopicsQuery();
	const handlePlay = () => {
		if (!topic) return;
		if (topic.activeSessionId) {
			navigate(APP_ROUTES.arcadeSession(topic.activeSessionId));
			return;
		}
		createSession.mutate(topic.id, {
			onSuccess: (id) => navigate(APP_ROUTES.arcadeSession(id)),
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
					<p className="text-sm text-white/70">{topic?.subject}</p>
				</div>
			</div>

			{/* Horizontal Mini-Game Switcher */}
			<div className="flex gap-2 overflow-x-auto pb-1">
				{topics.map((game) => (
					<Link
						key={game.id}
						to={APP_ROUTES.arcadeTopic(game.id)}
						className={cn(
							'min-h-[40px] shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition-colors',
							String(game.id) === topicId
								? 'border-arcade-glow bg-arcade-glow/20 text-arcade-glow'
								: 'border-white/20 bg-white/5 text-white/80 hover:bg-white/15',
						)}
					>
						{game.name}
					</Link>
				))}
			</div>

			<div className="space-y-4 rounded-xl border border-arcade-glow/25 bg-white/5 p-5">
				<p>{topic?.challengeCount} thử thách</p>
				<Button variant="arcade" disabled={!topic} isLoading={createSession.isPending} onClick={handlePlay}>
					<Play className="size-4" aria-hidden="true" />
					{topic?.activeSessionId ? 'Tiếp tục' : 'Bắt đầu ải'}
				</Button>
				{createSession.isError && <p role="alert">Chưa mở được lượt chơi. Hãy thử lại.</p>}
			</div>
		</div>
	);
}
