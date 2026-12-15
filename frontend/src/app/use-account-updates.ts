import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { assignmentKeys } from '@/features/assignments';
import { familyKeys } from '@/features/family';
import { classroomKeys } from '@/features/classrooms';
import { useSession } from '@/shared/auth/use-session';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { MessageContentType as Code, WebSocketAction } from '@/shared/api/realtime/realtime-codes';
import { useRealtime } from '@/shared/api/realtime/use-realtime';

export function useAccountUpdates() {
	const { token, user } = useSession();
	const client = useQueryClient();
	const id = user?.id;
	useEffect(() => {
		if (!token || !id) return;
		void realtimeClient.connect(token).catch(() => {
			// REST queries remain usable when SignalR is unavailable.
		});
	}, [token, id]);

	function refresh(code?: Code) {
		if (!id) return;
		const access = code === Code.AccessChanged;
		const refreshKey = (queryKey: readonly unknown[]) => {
			if (access) void client.resetQueries({ queryKey });
			else void client.invalidateQueries({ queryKey });
		};
		if (code !== Code.WeeklyDigestReady) {
			refreshKey(assignmentKeys.records(id));
			if (access || !code) refreshKey(classroomKeys.all);
			// Preserve the in-progress editor while REST rechecks the attempt.
			void client.invalidateQueries({ queryKey: assignmentKeys.attempts(id) });
		}
		if (code !== Code.AssignmentsChanged)
			refreshKey(access || !code ? familyKeys.account(id) : familyKeys.reports(id));
	}

	useRealtime<{ version: number }>(
		WebSocketAction.AccountUpdates,
		[Code.AssignmentsChanged, Code.WeeklyDigestReady, Code.AccessChanged],
		(message, envelope) => {
			if (message?.version === 1) refresh(envelope.data.messageContentType);
		},
		{ enabled: !!id && !!token, onReconnected: () => refresh() },
	);
}
