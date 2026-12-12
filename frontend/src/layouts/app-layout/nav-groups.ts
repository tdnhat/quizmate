import { APP_ROUTES } from '@/config/app-routes';
import {
	BookCheck,
	BookOpen,
	FolderTree,
	House,
	Layers,
	Settings,
	type LucideIcon,
} from '@/shared/icons';

export interface NavItem {
	icon: LucideIcon;
	name: string;
	path: string;
}

export interface NavGroup {
	key: 'core' | 'admin' | 'account';
	/** Small heading above the group; the core group needs none. */
	label?: string;
	items: NavItem[];
}

/**
 * Navigation shared by the desktop rail and the mobile drawer.
 * Logout is not a route, so each surface renders it at the end of the account group.
 */
export function buildNavGroups({ isAdmin }: { isAdmin: boolean }): NavGroup[] {
	return [
		{
			key: 'core',
			items: [
				{ icon: House, name: 'Home', path: APP_ROUTES.home },
				{ icon: Layers, name: 'Subjects', path: APP_ROUTES.subjects },
				{ icon: BookCheck, name: 'Quizzes', path: APP_ROUTES.quizzes },
				{ icon: BookOpen, name: 'Library', path: APP_ROUTES.library },
			],
		},
		...(isAdmin
			? [
					{
						key: 'admin' as const,
						label: 'Admin',
						items: [
							{
								icon: FolderTree,
								name: 'Manage Curriculum',
								path: APP_ROUTES.adminCurriculum,
							},
						],
					},
				]
			: []),
		{
			key: 'account',
			label: 'Account',
			items: [{ icon: Settings, name: 'Settings', path: APP_ROUTES.settings }],
		},
	];
}

export const LOGOUT_LABEL = 'Log out';
