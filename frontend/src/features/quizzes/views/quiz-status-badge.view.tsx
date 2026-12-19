import { StatusBadge } from '@/shared/ui/status-badge';
import { ADMIN_MESSAGES } from '../configurations/messages.const';

export function QuizStatusBadge({ status }: { status: string }) {
	const label = status === 'Draft' || status === 'Published' || status === 'Archived'
		? ADMIN_MESSAGES.statuses[status]
		: 'Unknown status';
	return (
		<StatusBadge tone={status === 'Published' ? 'success' : status === 'Draft' ? 'warning' : 'neutral'}>
			{label}
		</StatusBadge>
	);
}
