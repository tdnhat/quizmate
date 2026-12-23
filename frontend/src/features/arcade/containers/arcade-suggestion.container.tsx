import { Link } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { localize as t } from '@/lib/language';
import { activePersona, hasRole } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { useDevelopmentMode } from '@/shared/hooks/use-development-mode';
import { useArcadeTopics } from '../hooks/arcade.queries';

export function ArcadeSuggestion({ topicId }: { topicId: number }) {
	const { user } = useSession();
	const [released] = useDevelopmentMode(user?.id);
	const allowed = released && hasRole(user, 'Student') && activePersona(user) === 'Student';
	const topics = useArcadeTopics(allowed);
	if (!allowed || topics.isError || topics.isFetching) return null;
	const topic = topics.data?.find((item) => item.id === topicId && item.challengeCount > 0);
	if (!topic) return null;
	return (
		<div className="space-y-2 rounded-control bg-surface-muted p-3 text-sm wrap-anywhere">
			<p>{t('Practice a weaker topic in Arcade', 'Luyện chủ đề còn yếu qua trò chơi')} · {topic.name}</p>
			<Link className="inline-flex min-h-11 items-center font-medium text-brand underline"
				to={topic.activeSessionId ? R.arcadeSession(topic.activeSessionId) : R.arcadeTopic(topic.id)}>
				{topic.activeSessionId ? t('Continue game', 'Tiếp tục chơi') : t('Explore challenges', 'Xem thử thách')}
			</Link>
			<p className="text-text-secondary">{t('Separate game history. No effect on grades or XP.',
				'Lịch sử chơi được lưu riêng. Không thay đổi điểm bài làm hoặc XP.')}</p>
		</div>
	);
}
