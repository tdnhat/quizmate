import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { libraryKeys } from '@/features/library';
import { useSession } from '@/shared/auth/use-session';
import type { Filters, SaveItem, ImportRequest } from '../models/question-bank';
import { bankApi } from '../api/question-bank.api';
import { bankKeys } from './question-bank.keys';
export function useItems(f: Filters, enabled = true) {
	const { user } = useSession();
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: bankKeys.list(user?.id ?? 0, f),
		queryFn: () => bankApi.list(f),
		enabled: !!user && enabled,
		retry: false,
	});
}
export function useAdjacentQuestion() {
	const client = useQueryClient();
	const { user } = useSession();
	return useMutation({
		mutationFn: (filter: Filters) => client.fetchQuery({
			queryKey: bankKeys.list(user?.id ?? 0, filter),
			queryFn: () => bankApi.list(filter),
			retry: false,
		}),
	});
}

export function useItem(id: number) {
	const { user } = useSession();
	return useQuery({
		meta: { skipGlobalError: true },
		queryKey: bankKeys.detail(user?.id ?? 0, id),
		queryFn: () => bankApi.detail(id),
		enabled: !!id && !!user,
		retry: false,
	});
}
export function useBankMutations() {
	const client = useQueryClient();
	const { user } = useSession();
	const userId = user?.id ?? 0;
	const refreshLists = () => client.invalidateQueries({ queryKey: bankKeys.lists(userId) });
	const meta = { skipGlobalError: true };
	const save = useMutation({
		meta,
		mutationFn: ({ id, input }: { id?: number; input: SaveItem }) =>
			id ? bankApi.update(id, input) : bankApi.create(input),
		onSuccess: (_, { id }) => {
			if (!id) return refreshLists();
			return Promise.all([
				refreshLists(),
				client.invalidateQueries({ queryKey: bankKeys.detail(userId, id), exact: true }),
			]);
		},
	});
	const remove = useMutation({
		meta,
		mutationFn: bankApi.remove,
		onSuccess: (_, id) => {
			client.removeQueries({ queryKey: bankKeys.detail(userId, id), exact: true });
			return refreshLists();
		},
	});
	const generate = useMutation({
		meta,
		mutationFn: bankApi.generate,
		onSuccess: () => {
			void client.invalidateQueries({ queryKey: libraryKeys.all });
		},
	});
	return { save, remove, generate };
}
export function useImportItems() {
	const client = useQueryClient();
	return useMutation({
		meta: { skipGlobalError: true },
		mutationFn: ({ id, input }: { id: number; input: ImportRequest }) =>
			bankApi.importItems(id, input),
		onSuccess: () => {
			void client.invalidateQueries({ queryKey: libraryKeys.all });
		},
	});
}
