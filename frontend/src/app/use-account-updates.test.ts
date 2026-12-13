import { renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { MessageContentType as Code, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { useAccountUpdates } from './use-account-updates';

const client = vi.hoisted(() => ({ resetQueries: vi.fn(), invalidateQueries: vi.fn() }));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
	...(await importOriginal<typeof import('@tanstack/react-query')>()),
	useQueryClient: () => client,
}));
vi.mock('@/shared/auth/use-session', () => ({
	useSession: () => ({ token: 'test', user: { id: 7 } }),
}));

it('refreshes from REST on duplicate hints and reconnect, ignores other versions and unsubscribes', () => {
	const connect = vi.spyOn(realtimeClient, 'connect').mockResolvedValue('connection');
	const { unmount } = renderHook(() => useAccountUpdates());
	const send = (version: number) =>
		realtimeClient.dispatchEnvelope({
			action: WebSocketAction.AccountUpdates,
			data: {
				senderId: null,
				messageContentType: Code.WeeklyDigestReady,
				message: { version },
			},
		});
	send(2);
	expect(client.invalidateQueries).not.toHaveBeenCalled();
	send(1);
	send(1);
	expect(client.invalidateQueries.mock.calls).toEqual(
		Array(2).fill([{ queryKey: ['family', 7, 'reports'] }]),
	);
	const connected = () =>
		realtimeClient.dispatchEnvelope({
			action: WebSocketAction.WsConnectionId,
			data: { senderId: null, messageContentType: Code.WsConnected, message: 'new-id' },
		});
	connected();
	(realtimeClient as unknown as { awaitReconnectCallback: boolean }).awaitReconnectCallback =
		true;
	connected();
	expect(client.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['assignments'] });
	expect(client.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['family', 7] });
	unmount();
	client.invalidateQueries.mockClear();
	send(1);
	expect(client.invalidateQueries).not.toHaveBeenCalled();
	connect.mockRestore();
});
