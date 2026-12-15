import { useQuery } from '@tanstack/react-query';
import { useSession } from '@/shared/auth/use-session';
import { assignmentsApi } from '../api/assignments.api';
import { assignmentKeys } from './assignments.keys';

export function useUpcomingAssignments(enabled: boolean) {
	const { user } = useSession();
	return useQuery({
		queryKey: assignmentKeys.upcoming(user?.id ?? 0),
		enabled: !!user && enabled,
		meta: { skipGlobalError: true },
		queryFn: async ({ signal }) => {
			const page = await assignmentsApi.mine(
				{ page: 1, pageSize: 1, upcoming: true },
				signal,
			);
			return page.items;
		},
	});
}
