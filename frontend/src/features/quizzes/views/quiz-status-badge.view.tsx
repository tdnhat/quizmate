import { StatusBadge } from '@/shared/ui/status-badge';
import { ADMIN_MESSAGES } from '../configurations/messages.const';

export function QuizStatusBadge({ status }: { status: string }) {
	const label = status === 'Draft' || status === 'Published' || status === 'Archived'
		? ADMIN_MESSAGES.statuses[status]
		: 'Unknown status';
	return (
		<StatusBadge tone={status === 'Published' ? 'success' : 'neutral'}>
			<span aria-hidden="true" className="mr-1 size-1.5 rounded-full bg-current" />
			{label}
		</StatusBadge>
	);
}
