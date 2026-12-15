import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { arcadeApi } from '../api/arcade.api';
import { arcadeKeys } from './arcade.keys';
import { useFinishArcade } from './arcade.queries';

it('finishing refreshes the current session, its topic and relevant history only', async () => {
	const client = new QueryClient();
	const finish = vi.spyOn(arcadeApi, 'finish').mockResolvedValue(7);
	const changed = [
		arcadeKeys.topics(),
		arcadeKeys.topic(3),
		arcadeKeys.session(7),
		arcadeKeys.summary(7),
		[...arcadeKeys.history(), 1, 20],
		[...arcadeKeys.history(3), 2, 20],
	];
	const untouched = [
		arcadeKeys.topic(4),
		arcadeKeys.session(8),
		arcadeKeys.summary(8),
		[...arcadeKeys.history(4), 1, 20],
	];
	for (const key of [...changed, ...untouched]) client.setQueryData(key, {});
	const { result, unmount } = renderHook(() => useFinishArcade(7, 3), {
		wrapper: ({ children }) => (
			<QueryClientProvider client={client}>{children}</QueryClientProvider>
		),
	});
	try {
		await act(async () => {
			await result.current.mutateAsync();
		});
		for (const key of changed) expect(client.getQueryState(key)?.isInvalidated).toBe(true);
		for (const key of untouched) expect(client.getQueryState(key)?.isInvalidated).toBe(false);
	} finally {
		unmount();
		finish.mockRestore();
		client.clear();
	}
});
