import { StatusBadge } from '@/shared/ui/status-badge';
import { QUIZ_SESSIONS_MESSAGES } from '../configurations/messages.const';

export function SessionStatus({ status }: { status: string }) {
	const labels = QUIZ_SESSIONS_MESSAGES.status;
	switch (status) {
		case 'Waiting': return <StatusBadge tone="warning">{labels.waiting}</StatusBadge>;
		case 'Active': return <StatusBadge tone="info">{labels.live}</StatusBadge>;
		case 'Completed': return <StatusBadge tone="success">{labels.completed}</StatusBadge>;
		default: return <StatusBadge>{labels.unknown}</StatusBadge>;
	}
}
