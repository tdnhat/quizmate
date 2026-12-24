import { localize } from '@/lib/language';
import { studioSource } from '@/shared/quiz-studio-source';
import { APP_ROUTES } from '@/config/app-routes';
import { isArcadePracticeEnabled } from '@/config/feature-flags';
import { activePersona, hasRole, isAdmin, type RoleBearer } from '@/shared/auth/permissions';
import {
	BarChart3,
	ChartLine,
	BookOpen,
	Star,
	Clock,
	ClipboardCheck,
	ClipboardList,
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
	key: 'learn' | 'teach' | 'create' | 'admin' | 'account' | 'progress' | 'connect';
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
	user: (RoleBearer & { defaultPersona?: string | null }) | null,
	arcade = isArcadePracticeEnabled(),
): NavGroup[] {
	if (!user) return [{ key: 'learn', label: localize('Learn', 'Học tập'), items: catalogue }];
	const admin = isAdmin(user);
	const teacher = hasRole(user, 'Teacher');
	const parent = hasRole(user, 'Parent');
	const student = hasRole(user, 'Student');
	const R = APP_ROUTES;
	const role = activePersona(user);
	const home = { icon: House, name: localize('Home', 'Trang chủ'), path: R.home };
	const classes = { icon: School, name: localize('Classrooms', 'Lớp học'), path: R.classrooms };
	const tasks = {
		icon: ClipboardList,
		name: localize('Assignments', 'Bài tập'),
		path: R.assignments,
	};
	const progress = {
		icon: ChartLine,
		name: localize('My learning', 'Việc học của tôi'),
		path: R.learning,
	};
	const family =
		student || parent || admin
			? [{ icon: UsersRound, name: localize('Family', 'Gia đình'), path: R.family }]
			: [];
	const games =
		student && arcade
			? [{ icon: Gamepad2, name: localize('Arcade', 'Trò chơi'), path: R.arcade }]
			: [];
	const studio: NavGroup = {
		key: 'create',
		label: 'QuizMate Studio',
		items: [
			{
				icon: SquarePen,
				name: localize('Studio editor', 'Studio Biên soạn'),
				path: R.quizCreate,
			},
			...(teacher || admin
				? [
						{
							icon: BookOpen,
							name: localize('Question bank', 'Ngân hàng câu hỏi'),
							path: R.questionBank,
						},
					]
				: []),
			{
				icon: FolderOpen,
				name: localize('Library & projects', 'Thư viện và dự án'),
				path: R.library,
			},
		],
	};
	const groups: NavGroup[] = [];
	const personal: NavGroup = {
		key: 'learn',
		label: localize('Personal learning', 'Học tập cá nhân'),
		items: [...catalogue, ...games, tasks, progress],
	};
	const teaching = teacher || admin ? [
		{ icon: ClipboardCheck, name: localize('Submissions', 'Bài nộp'), path: R.submissions },
		{ icon: Gamepad2, name: localize('Host a quiz', 'Chọn đề tạo phòng'), path: R.hostPicker },
	] : [];
	if (role !== 'Teacher') studio.items.push(...teaching);
	if (role === 'Teacher') {
		groups.push(
			{
				key: 'teach',
				label: localize('Teaching & management', 'Giảng dạy và quản lý'),
				items: [
					home,
					classes,
					...teaching,
					{
						icon: Network,
						name: localize('Class reports', 'Báo cáo lớp học'),
						path: R.home + '#reports',
					},
					...family,
				],
			},
			studio,
			personal,
		);
	} else if (role === 'Parent') {
		groups.push(
			{
				key: 'teach',
				label: localize('Support your child', 'Đồng hành cùng con'),
				items: [
					home,
					{
						icon: Star,
						name: localize('Progress & scores', 'Tiến độ và điểm số'),
						path: R.home + '#progress',
					},
					{
						icon: BookOpen,
						name: localize('Skill map', 'Bản đồ kỹ năng'),
						path: R.home + '#skills',
					},
					...family,
				],
			},
			{ ...personal, items: [...personal.items, classes] },
			studio,
		);
	} else if (role === 'Admin') {
		groups.push(
			{ ...personal, items: [home, ...personal.items] },
			{ key: 'teach', label: localize('Teach', 'Giảng dạy'), items: [classes, ...family] },
			studio,
		);
	} else {
		groups.push(
			{
				key: 'learn',
				label: localize('Learn', 'Học tập'),
				items: [
					home,
					...catalogue,
					tasks,
					{
						icon: Clock,
						name: localize('Mistake notebook', 'Sổ tay câu sai'),
						path: R.learning + '#mistakes',
					},
					...games,
				],
			},
			{
				key: 'progress',
				label: localize('Progress & activity', 'Tiến độ và hoạt động'),
				items: [progress],
			},
			{
				key: 'connect',
				label: localize('Classes & family', 'Lớp học và gia đình'),
				items: [classes, ...family],
			},
			studio,
		);
	}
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
					icon: BarChart3,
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

// Prefer the most specific route and match only whole path segments.
export function activeNavPath(groups: NavGroup[], pathname: string, state?: unknown) {
	if (/^\/(?:studio\/quizzes\/\d+|quizzes\/\d+\/edit)\/?$/.test(pathname)) {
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
	'relative flex items-center gap-3 rounded-control px-3 text-sm font-medium text-text-subtle transition-colors hover:bg-surface-muted hover:text-text-primary',
	'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring',
	'aria-[current=page]:bg-brand-subtle aria-[current=page]:font-semibold aria-[current=page]:[&_svg]:stroke-[2.5] aria-[current=page]:text-brand-on-subtle',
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
	[APP_ROUTES.home + '#progress']: localize('Progress', 'Tiến độ'),
	[APP_ROUTES.home + '#skills']: localize('Skills', 'Kỹ năng'),
	[APP_ROUTES.library]: localize('Library', 'Thư viện'),
	[APP_ROUTES.quizzes]: localize('Quizzes', 'Trắc nghiệm'),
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
	Parent: [
		APP_ROUTES.home,
		APP_ROUTES.family,
		APP_ROUTES.home + '#progress',
		APP_ROUTES.home + '#skills',
	],
	Admin: [APP_ROUTES.home, APP_ROUTES.adminQuizzes, APP_ROUTES.adminResults, APP_ROUTES.library],
};
export function mobileDestinations(
	user: RoleBearer & { defaultPersona?: string },
	groups: NavGroup[],
) {
	const persona = activePersona(user);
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
