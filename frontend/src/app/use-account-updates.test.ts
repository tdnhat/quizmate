import { renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { MessageContentType as Code, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { assignmentKeys } from '@/features/assignments';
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
	expect(client.invalidateQueries).toHaveBeenCalledWith({ queryKey: assignmentKeys.records(7) });
	expect(client.invalidateQueries).toHaveBeenCalledWith({ queryKey: assignmentKeys.attempts(7) });
	expect(client.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['family', 7] });
	unmount();
	client.invalidateQueries.mockClear();
	send(1);
	expect(client.invalidateQueries).not.toHaveBeenCalled();
	connect.mockRestore();
});

it('resets private lists on AccessChanged and refreshes assignments only on AssignmentsChanged', () => {
	const connect = vi.spyOn(realtimeClient, 'connect').mockResolvedValue('connection');
	client.invalidateQueries.mockClear();
	client.resetQueries.mockClear();
	const { unmount } = renderHook(() => useAccountUpdates());
	const send = (code: Code) =>
		realtimeClient.dispatchEnvelope({
			action: WebSocketAction.AccountUpdates,
			data: { senderId: null, messageContentType: code, message: { version: 1 } },
		});

	send(Code.AssignmentsChanged);
	expect(client.resetQueries).not.toHaveBeenCalled();
	expect(client.invalidateQueries).toHaveBeenCalledWith({ queryKey: assignmentKeys.records(7) });
	expect(client.invalidateQueries).toHaveBeenCalledWith({ queryKey: assignmentKeys.attempts(7) });
	expect(client.invalidateQueries).not.toHaveBeenCalledWith({ queryKey: ['classrooms'] });
	expect(client.invalidateQueries).not.toHaveBeenCalledWith(
		expect.objectContaining({ queryKey: expect.arrayContaining(['family']) }),
	);

	client.invalidateQueries.mockClear();
	send(Code.AccessChanged);
	expect(client.resetQueries).toHaveBeenCalledWith({ queryKey: assignmentKeys.records(7) });
	expect(client.resetQueries).not.toHaveBeenCalledWith({ queryKey: assignmentKeys.account(7) });
	expect(client.resetQueries).not.toHaveBeenCalledWith({ queryKey: assignmentKeys.attempts(7) });
	expect(client.invalidateQueries).toHaveBeenCalledWith({ queryKey: assignmentKeys.attempts(7) });
	expect(client.resetQueries).toHaveBeenCalledWith({ queryKey: ['classrooms'] });
	expect(client.resetQueries).toHaveBeenCalledWith({ queryKey: ['family', 7] });
	unmount();
	connect.mockRestore();
});
