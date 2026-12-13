import { APP_ROUTES } from '@/config/app-routes';
import {
	BookCheck,
	BookOpen,
	GraduationCap,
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
export function buildNavGroups({
	isAdmin,
	family = false,
	teacher = false,
	isAuthenticated = true,
}: {
	isAdmin: boolean;
	family?: boolean;
	teacher?: boolean;
	isAuthenticated?: boolean;
}): NavGroup[] {
	// Guests can browse the public catalogue; everything else needs an account.
	if (!isAuthenticated) {
		return [
			{
				key: 'core',
				items: [
					{ icon: Layers, name: 'Subjects', path: APP_ROUTES.subjects },
					{ icon: BookCheck, name: 'Quizzes', path: APP_ROUTES.quizzes },
				],
			},
		];
	}

	return [
		{
			key: 'core',
			items: [
				{ icon: House, name: 'Home', path: APP_ROUTES.home },
				{ icon: Layers, name: 'Subjects', path: APP_ROUTES.subjects },
				{ icon: BookCheck, name: 'Quizzes', path: APP_ROUTES.quizzes },
				...(teacher || isAdmin
					? [{ icon: FolderTree, name: 'Question bank', path: APP_ROUTES.questionBank }]
					: []),
				{ icon: BookOpen, name: 'Library', path: APP_ROUTES.library },
				{ icon: GraduationCap, name: 'Classrooms', path: APP_ROUTES.classrooms },
				...(family || isAdmin
					? [{ icon: House, name: 'Family', path: APP_ROUTES.family }]
					: []),
				{ icon: BookOpen, name: 'My learning', path: APP_ROUTES.learning },
				{ icon: BookCheck, name: 'Assignments', path: APP_ROUTES.assignments },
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
							{
								icon: BookOpen,
								name: 'Manage quizzes',
								path: APP_ROUTES.adminQuizzes,
							},
							{ icon: BookCheck, name: 'All results', path: APP_ROUTES.adminResults },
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
export const LOGIN_LABEL = 'Log in';
export const REGISTER_LABEL = 'Register';

/** Login URL that brings the user back to the page they were browsing. */
export function buildLoginPath(pathname: string, search = ''): string {
	return `${APP_ROUTES.login}?returnUrl=${encodeURIComponent(`${pathname}${search}`)}`;
}
