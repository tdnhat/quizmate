import { ArrowLeft, Play } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/shared/lib/cn';
import { Alert, Button } from '@/shared/ui';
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
		<div className="space-y-5 rounded-md bg-arcade-stage-deep p-4 text-white lg:bg-transparent lg:p-0 lg:text-text-default">
			<div className="arcade-stage flex items-center gap-4 rounded-md p-6">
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
			<div className="grid gap-3 sm:grid-cols-2">
				{topics.map((game) => (
					<Link
						key={game.id}
						to={APP_ROUTES.arcadeTopic(game.id)}
						className={cn(
							'flex min-h-24 flex-col justify-between gap-3 rounded-md border p-4 text-sm font-bold transition-colors',
							String(game.id) === topicId
								? 'border-arcade-glow bg-arcade-glow/20 text-arcade-glow lg:border-brand-default lg:bg-brand-subtle lg:text-brand-strong'
								: 'border-white/20 bg-white/5 text-white/80 hover:bg-white/15 lg:border-border-subtle lg:bg-surface-default lg:text-text-default lg:hover:border-brand-default',
						)}
					>
						{game.name}
						<span className="text-xs font-medium">{game.grade} · {game.challengeCount} thử thách</span>
					</Link>
				))}
			</div>

			<div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-arcade-glow/25 bg-white/5 p-5 lg:border-border-subtle lg:bg-surface-default">
				<p>{topic?.challengeCount} thử thách</p>
				<Button variant="arcade" disabled={!topic} isLoading={createSession.isPending} onClick={handlePlay}>
					<Play className="size-4" aria-hidden="true" />
					{topic?.activeSessionId ? 'Tiếp tục' : 'Bắt đầu ải'}
				</Button>
				{createSession.isError && <Alert tone="danger">Chưa mở được lượt chơi. Hãy thử lại.</Alert>}
			</div>
		</div>
	);
}
