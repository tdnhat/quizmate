import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { bankApi } from '../api/question-bank.api';
import type { SaveItem } from '../models/question-bank';
import { bankKeys } from './question-bank.keys';
import { useBankMutations } from './question-bank.queries';

vi.mock('@/shared/auth/use-session', () => ({ useSession: () => ({ user: { id: 1 } }) }));

it('refreshes only the current user lists and edited question, then evicts deleted detail', async () => {
	const client = new QueryClient();
	const list = bankKeys.list(1, { scope: 'mine', page: 1 });
	const otherList = bankKeys.list(2, { scope: 'all', page: 1 });
	const edited = bankKeys.detail(1, 7);
	const other = bankKeys.detail(1, 8);
	for (const key of [list, otherList, edited, other]) client.setQueryData(key, {});
	const update = vi.spyOn(bankApi, 'update').mockResolvedValue(7);
	const remove = vi.spyOn(bankApi, 'remove').mockResolvedValue(undefined);
	const { result, unmount } = renderHook(useBankMutations, {
		wrapper: ({ children }) => (
			<QueryClientProvider client={client}>{children}</QueryClientProvider>
		),
	});
	try {
		await act(async () => {
			await result.current.save.mutateAsync({ id: 7, input: {} as SaveItem });
		});
		expect(client.getQueryState(list)?.isInvalidated).toBe(true);
		expect(client.getQueryState(edited)?.isInvalidated).toBe(true);
		expect(client.getQueryState(other)?.isInvalidated).toBe(false);
		expect(client.getQueryState(otherList)?.isInvalidated).toBe(false);
		await act(async () => {
			await result.current.remove.mutateAsync(7);
		});
		expect(client.getQueryState(edited)).toBeUndefined();
		expect(client.getQueryState(other)?.isInvalidated).toBe(false);
	} finally {
		unmount();
		update.mockRestore();
		remove.mockRestore();
		client.clear();
	}
});
