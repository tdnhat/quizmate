import { httpClient } from '@/shared/api/http-client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { getAccessToken, setAccessToken } from './token-storage';
import { useSession } from './use-session';

it('clears the token before stopping the realtime connection on sign-out', () => {
	const tokenWhenStopped: Array<string | null> = [];
	const disconnect = vi.spyOn(realtimeClient, 'disconnect').mockImplementation(async () => {
		tokenWhenStopped.push(getAccessToken());
	});
	const me = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: null });
	setAccessToken('test-token');
	const queryClient = new QueryClient();
	const wrapper = ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
	const { result } = renderHook(() => useSession(), { wrapper });

	act(() => result.current.clearSession());

	expect(disconnect).toHaveBeenCalledTimes(1);
	expect(tokenWhenStopped).toEqual([null]);
	disconnect.mockRestore();
	me.mockRestore();
});
