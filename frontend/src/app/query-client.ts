import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { isApiError } from '@/shared/api/api-error';
import { notify } from '@/shared/notify';

function handleGlobalError(error: unknown) {
	if (isApiError(error)) {
		if (error.isCancelled || error.status === 401) {
			return;
		}
	}
	notify.error(error);
}

export function createQueryClient(): QueryClient {
	return new QueryClient({
		queryCache: new QueryCache({
			onError: (error, query) => {
				if (query.meta?.skipGlobalError) return;
				handleGlobalError(error);
			},
		}),
		mutationCache: new MutationCache({
			onError: (error, _variables, _context, mutation) => {
				if (mutation.options.onError || mutation.meta?.skipGlobalError) return;
				handleGlobalError(error);
			},
		}),
		defaultOptions: {
			queries: {
				staleTime: 30_000,
				retry: 1,
				refetchOnWindowFocus: false,
			},
			mutations: {
				retry: 0,
			},
		},
	});
}
