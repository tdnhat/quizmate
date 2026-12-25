export interface NotificationItem {
	id: string;
	type: 'assignment' | 'classroom' | 'family' | 'system';
	title: string;
	targetUrl: string;
	isRead: boolean;
	createdAt: string;
}

export interface NotificationsFeed {
	items: NotificationItem[];
	unreadCount: number;
}

/**
 * Typed adapter for topbar notifications (BE P1/P2 scope from be-fe-integration-notes.md §1).
 * Swap implementation here when `/api/notifications` is added on the backend.
 */
export async function fetchNotifications(): Promise<NotificationsFeed> {
	return { items: [], unreadCount: 0 };
}

export async function markNotificationRead(notificationId: string): Promise<void> {
	// No-op until BE notification endpoint is enabled.
	void notificationId;
}
