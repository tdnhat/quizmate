import { useQuery } from '@tanstack/react-query';
import { useSession } from '@/shared/auth/use-session';
import { assignmentsApi } from '../api/assignments.api';
import type { Assignment } from '../models/assignments';
import { assignmentKeys } from './assignments.keys';

export function useUpcomingAssignments(enabled: boolean) {
	const { user } = useSession();
	return useQuery({
		queryKey: assignmentKeys.upcoming(user?.id ?? 0),
		enabled: !!user && enabled,
		refetchOnWindowFocus: 'always',
		meta: { skipGlobalError: true },
		queryFn: async ({ signal }) => {
			const items: Assignment[] = [];
			// The server orders by creation date, so a later page can contain the nearest deadline.
			for (let page = 1; ; page++) {
				const batch = await assignmentsApi.mine({ page, pageSize: 100 }, signal);
				items.push(...batch.items);
				if (!batch.items.length || page * batch.pageSize >= batch.totalCount) return items;
			}
		},
	});
}
