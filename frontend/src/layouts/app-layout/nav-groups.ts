import { APP_ROUTES } from '@/config/app-routes';
import { hasRole, isAdmin, type RoleBearer } from '@/shared/auth/permissions';
import {
	ChartLine,
	ClipboardCheck,
	ClipboardList,
	Database,
	FileCog,
	FolderOpen,
	House,
	LibraryBig,
	ListChecks,
	Network,
	School,
	Settings,
	SquarePen,
	UsersRound,
	type LucideIcon,
} from '@/shared/icons';

export interface NavItem {
	icon: LucideIcon;
	name: string;
	path: string;
}
export interface NavGroup {
	key: 'learn' | 'teach' | 'create' | 'admin' | 'account';
	label: string;
	items: NavItem[];
}

const catalogue: NavItem[] = [
	{ icon: LibraryBig, name: 'Subjects', path: APP_ROUTES.subjects },
	{ icon: ListChecks, name: 'Quizzes', path: APP_ROUTES.quizzes },
];

export const SETTINGS_LABEL = 'Settings';
export const accountGroup: NavGroup = {
	key: 'account',
	label: 'Account',
	items: [{ icon: Settings, name: SETTINGS_LABEL, path: APP_ROUTES.settings }],
};

export function buildNavGroups(user: RoleBearer | null): NavGroup[] {
	if (!user) return [{ key: 'learn', label: 'Learn', items: catalogue }];
	const admin = isAdmin(user);
	const teacher = hasRole(user, 'Teacher');
	const parent = hasRole(user, 'Parent');
	const student = hasRole(user, 'Student');
	const learn: NavGroup = {
		key: 'learn',
		label: 'Learn',
		items: [
			{ icon: House, name: 'Home', path: APP_ROUTES.home },
			...catalogue,
			{ icon: ChartLine, name: 'My learning', path: APP_ROUTES.learning },
			{ icon: ClipboardList, name: 'Assignments', path: APP_ROUTES.assignments },
		],
	};
	const groups = [learn];
	// Students without a teaching or parent role reach their classroom through Learn.
	const community: NavItem[] = [
		{ icon: School, name: 'Classrooms', path: APP_ROUTES.classrooms },
	];
	if (student || parent || admin)
		community.push({ icon: UsersRound, name: 'Family', path: APP_ROUTES.family });
	if (teacher || parent || admin) groups.push({ key: 'teach', label: 'Teach', items: community });
	else learn.items.push(...community);
	groups.push({
		key: 'create',
		label: 'Create',
		items: [
			{ icon: FolderOpen, name: 'Library', path: APP_ROUTES.library },
			...(teacher || admin
				? [{ icon: Database, name: 'Question bank', path: APP_ROUTES.questionBank }]
				: []),
			{ icon: SquarePen, name: 'Create quiz', path: APP_ROUTES.quizCreate },
		],
	});
	if (admin)
		groups.push({
			key: 'admin',
			label: 'Admin',
			items: [
				{ icon: FileCog, name: 'Manage quizzes', path: APP_ROUTES.adminQuizzes },
				{ icon: ClipboardCheck, name: 'All results', path: APP_ROUTES.adminResults },
				{ icon: Network, name: 'Manage curriculum', path: APP_ROUTES.adminCurriculum },
			],
		});
	return groups;
}

// Prefer /quizzes/create over /quizzes and match only whole path segments.
export function activeNavPath(groups: NavGroup[], pathname: string) {
	let active: string | undefined;
	for (const group of groups) {
		for (const { path } of group.items) {
			if (pathname === path) return path;
			if (pathname.startsWith(path + '/') && (!active || path.length > active.length))
				active = path;
		}
	}
	return active;
}

export const navLinkStyles = [
	'relative flex items-center gap-3 rounded-md px-3 text-sm text-text-subtle hover:bg-surface-muted hover:text-text-primary',
	'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring',
	'aria-[current=page]:bg-brand-subtle aria-[current=page]:font-semibold aria-[current=page]:text-brand-on-subtle',
	'aria-[current=page]:before:absolute aria-[current=page]:before:inset-y-2 aria-[current=page]:before:left-0',
	'aria-[current=page]:before:w-[3px] aria-[current=page]:before:rounded-r-full aria-[current=page]:before:bg-brand-default',
];
export const NAV_MESSAGES = {
	main: 'Main',
	skip: 'Skip to content',
	expand: 'Expand sidebar',
	collapse: 'Collapse sidebar',
	collapseShort: 'Collapse',
};
export const LOGOUT_LABEL = 'Log out';
export const LOGIN_LABEL = 'Log in';
export const REGISTER_LABEL = 'Register';

/** Login URL that brings the user back to the page they were browsing. */
export function buildLoginPath(pathname: string, search = ''): string {
	return `${APP_ROUTES.login}?returnUrl=${encodeURIComponent(`${pathname}${search}`)}`;
}
