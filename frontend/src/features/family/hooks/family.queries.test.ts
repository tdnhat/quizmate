import { afterEach, describe, expect, it, vi } from 'vitest';
import { realtimeClient } from '@/shared/api/realtime/realtime-client';
import { LINKS_POLL_MS, pollLinksWhileOffline } from './family.queries';

describe('pollLinksWhileOffline', () => {
	afterEach(() => vi.restoreAllMocks());

	it('does not poll while AccessChanged pushes can arrive', () => {
		vi.spyOn(realtimeClient, 'connectionId', 'get').mockReturnValue('connection-1');
		expect(pollLinksWhileOffline()).toBe(false);
	});

	it('polls while the realtime connection is down', () => {
		vi.spyOn(realtimeClient, 'connectionId', 'get').mockReturnValue(null);
		expect(pollLinksWhileOffline()).toBe(LINKS_POLL_MS);
	});
});
