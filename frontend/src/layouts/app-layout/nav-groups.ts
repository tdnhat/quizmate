import { localize } from '@/lib/language';
import { studioSource } from '@/shared/quiz-studio-source';
import { APP_ROUTES } from '@/config/app-routes';
import { isArcadePracticeEnabled } from '@/config/feature-flags';
import { hasRole, isAdmin, type RoleBearer } from '@/shared/auth/permissions';
import {
	ChartLine,
	ClipboardCheck,
	ClipboardList,
	Database,
	FileCog,
	FolderOpen,
	Gamepad2,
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
	{ icon: LibraryBig, name: localize('Subjects', 'Môn học'), path: APP_ROUTES.subjects },
	{ icon: ListChecks, name: localize('Quizzes', 'Bài trắc nghiệm'), path: APP_ROUTES.quizzes },
];

export const SETTINGS_LABEL = localize('Settings', 'Cài đặt');
export const accountGroup: NavGroup = {
	key: 'account',
	label: localize('Account', 'Tài khoản'),
	items: [{ icon: Settings, name: SETTINGS_LABEL, path: APP_ROUTES.settings }],
};

export function buildNavGroups(
	user: RoleBearer | null,
	arcade = isArcadePracticeEnabled(),
): NavGroup[] {
	if (!user) return [{ key: 'learn', label: localize('Learn', 'Học tập'), items: catalogue }];
	const admin = isAdmin(user);
	const teacher = hasRole(user, 'Teacher');
	const parent = hasRole(user, 'Parent');
	const student = hasRole(user, 'Student');
	const learn: NavGroup = {
		key: 'learn',
		label: localize('Learn', 'Học tập'),
		items: [
			{ icon: House, name: localize('Home', 'Trang chủ'), path: APP_ROUTES.home },
			...catalogue,
			...(student && arcade
				? [
						{
							icon: Gamepad2,
							name: localize('Arcade', 'Trò chơi'),
							path: APP_ROUTES.arcade,
						},
					]
				: []),
			{
				icon: ChartLine,
				name: localize('My learning', 'Việc học của tôi'),
				path: APP_ROUTES.learning,
			},
			{
				icon: ClipboardList,
				name: localize('Assignments', 'Bài tập'),
				path: APP_ROUTES.assignments,
			},
		],
	};
	const groups = [learn];
	// Students without a teaching or parent role reach their classroom through Learn.
	const community: NavItem[] = [
		{ icon: School, name: localize('Classrooms', 'Lớp học'), path: APP_ROUTES.classrooms },
	];
	if (student || parent || admin)
		community.push({
			icon: UsersRound,
			name: localize('Family', 'Gia đình'),
			path: APP_ROUTES.family,
		});
	if (teacher || parent || admin)
		groups.push({ key: 'teach', label: localize('Teach', 'Giảng dạy'), items: community });
	else learn.items.push(...community);
	groups.push({
		key: 'create',
		label: localize('Create', 'Tạo'),
		items: [
			{ icon: FolderOpen, name: localize('Library', 'Thư viện'), path: APP_ROUTES.library },
			...(teacher || admin
				? [
						{
							icon: Database,
							name: localize('Question bank', 'Ngân hàng câu hỏi'),
							path: APP_ROUTES.questionBank,
						},
					]
				: []),
			{
				icon: SquarePen,
				name: localize('Create quiz', 'Tạo bài'),
				path: APP_ROUTES.quizCreate,
			},
		],
	});
	if (admin)
		groups.push({
			key: 'admin',
			label: localize('Admin', 'Quản trị'),
			items: [
				{
					icon: FileCog,
					name: localize('Manage quizzes', 'Quản lý bài'),
					path: APP_ROUTES.adminQuizzes,
				},
				{
					icon: ClipboardCheck,
					name: localize('All results', 'Tất cả kết quả'),
					path: APP_ROUTES.adminResults,
				},
				{
					icon: Network,
					name: localize('Manage curriculum', 'Quản lý chương trình'),
					path: APP_ROUTES.adminCurriculum,
				},
			],
		});
	return groups;
}

// Prefer /quizzes/create over /quizzes and match only whole path segments.
export function activeNavPath(groups: NavGroup[], pathname: string, state?: unknown) {
	if (/^\/quizzes\/\d+\/edit\/?$/.test(pathname)) {
		const source = studioSource(
			state,
			groups.some((group) => group.key === 'admin'),
		);
		if (groups.some((group) => group.items.some((item) => item.path === source.path))) {
			return source.path;
		}
	}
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
	main: localize('Main', 'Chính'),
	primary: localize('Primary', 'Điều hướng chính'),
	more: localize('More', 'Thêm'),
	menu: localize('Menu', 'Trình đơn'),
	account: localize('User menu', 'Trình đơn người dùng'),
	myQuizzes: localize('My quizzes', 'Bài của tôi'),
	create: localize('Create', 'Tạo'),
	manage: localize('Manage', 'Quản lý'),
	createQuiz: localize('Create quiz', 'Tạo bài'),
	skip: localize('Skip to content', 'Đến nội dung'),
	expand: localize('Expand sidebar', 'Mở rộng thanh bên'),
	collapse: localize('Collapse sidebar', 'Thu gọn thanh bên'),
	collapseShort: localize('Collapse', 'Thu gọn'),
};
export const LOGOUT_LABEL = localize('Log out', 'Đăng xuất');
export const LOGIN_LABEL = localize('Log in', 'Đăng nhập');
export const REGISTER_LABEL = localize('Register', 'Đăng ký');

/** Login URL that brings the user back to the page they were browsing. */
export function buildLoginPath(pathname: string, search = ''): string {
	return `${APP_ROUTES.login}?returnUrl=${encodeURIComponent(`${pathname}${search}`)}`;
}

export const mobileLabels: Partial<Record<string, string>> = {
	[APP_ROUTES.quizzes]: localize('Quizzes', 'Đề thi'),
	[APP_ROUTES.learning]: localize('Progress', 'Tiến độ'),
	[APP_ROUTES.assignments]: localize('Tasks', 'Bài tập'),
	[APP_ROUTES.classrooms]: localize('Classes', 'Lớp học'),
	[APP_ROUTES.adminResults]: localize('Results', 'Kết quả'),
	[APP_ROUTES.adminQuizzes]: NAV_MESSAGES.manage,
	[APP_ROUTES.quizCreate]: NAV_MESSAGES.create,
};

const primaryPaths = {
	Student: [APP_ROUTES.home, APP_ROUTES.quizzes, APP_ROUTES.assignments, APP_ROUTES.learning],
	Teacher: [APP_ROUTES.home, APP_ROUTES.classrooms, APP_ROUTES.library, APP_ROUTES.quizCreate],
	Parent: [APP_ROUTES.home, APP_ROUTES.family, APP_ROUTES.quizzes, APP_ROUTES.learning],
	Admin: [APP_ROUTES.home, APP_ROUTES.adminQuizzes, APP_ROUTES.adminResults, APP_ROUTES.library],
};
export function mobileDestinations(
	user: RoleBearer & { defaultPersona?: string },
	groups: NavGroup[],
) {
	const roles = ['Teacher', 'Parent', 'Student', 'Admin'] as const;
	const available = roles.filter((role) => hasRole(user, role));
	const persona =
		available.find((role) => role === user.defaultPersona) ?? available[0] ?? 'Student';
	const items = groups.flatMap((group) => group.items);
	const primary = primaryPaths[persona].flatMap((path) =>
		items.filter((item) => item.path === path),
	);
	const more = groups
		.map((group) => ({
			...group,
			items: group.items.filter((item) => !primary.includes(item)),
		}))
		.filter((group) => group.items.length);
	return { primary, more };
}
