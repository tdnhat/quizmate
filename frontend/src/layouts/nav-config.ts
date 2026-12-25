import {
	BookOpen,
	ClipboardList,
	Compass,
	FileBarChart2,
	FolderKanban,
	Gamepad2,
	Home,
	Layers,
	Library,
	PenSquare,
	Radio,
	ShieldCheck,
	Sparkles,
	UserCircle2,
	Users,
	type LucideIcon,
} from 'lucide-react';
import { APP_ROUTES } from '@/config/routes';
import type { AppRole } from '@/shared/constants/enums';

export interface NavItem {
	key: string;
	label: string;
	to: string;
	icon: LucideIcon;
	badge?: number;
}

/**
 * Exact role navigation matrix matching Stitch DESIGN.md §4.2 and be-fe-integration-notes.md §8.1.
 */
export const SIDEBAR_NAV_BY_ROLE: Record<AppRole, NavItem[]> = {
	Student: [
		{ key: 'home', label: 'Trang chủ', to: APP_ROUTES.home, icon: Home },
		{ key: 'subjects', label: 'Môn học', to: APP_ROUTES.subjects, icon: BookOpen },
		{ key: 'quizzes', label: 'Tất cả bộ đề', to: APP_ROUTES.quizzesAll, icon: Compass },
		{ key: 'assignments', label: 'Bài tập của tôi', to: APP_ROUTES.assignments, icon: ClipboardList },
		{ key: 'learning', label: 'Kỹ năng & Câu sai', to: APP_ROUTES.learning, icon: Sparkles },
		{ key: 'arcade', label: 'Arcade', to: APP_ROUTES.arcade, icon: Gamepad2 },
		{ key: 'library', label: 'Thư viện cá nhân', to: APP_ROUTES.library, icon: Library },
		{ key: 'family', label: 'Gia đình', to: APP_ROUTES.family, icon: Users },
	],
	Teacher: [
		{ key: 'home', label: 'Tổng quan', to: APP_ROUTES.home, icon: Home },
		{ key: 'classrooms', label: 'Lớp học', to: APP_ROUTES.classrooms, icon: Users },
		{ key: 'assignments', label: 'Bài tập', to: APP_ROUTES.assignments, icon: ClipboardList },
		{ key: 'live', label: 'Phòng thi Live', to: APP_ROUTES.hostPicker, icon: Radio },
		{ key: 'studio', label: 'Studio & Bộ đề', to: APP_ROUTES.studio, icon: PenSquare },
		{ key: 'bank', label: 'Ngân hàng câu hỏi', to: APP_ROUTES.questionBank, icon: Layers },
		{ key: 'matrix', label: 'Ma trận đề thi', to: APP_ROUTES.examMatrix, icon: FolderKanban },
	],
	Parent: [
		{ key: 'home', label: 'Tổng quan', to: APP_ROUTES.home, icon: Home },
		{ key: 'family', label: 'Quản lý tài khoản con', to: APP_ROUTES.family, icon: Users },
		{ key: 'reports', label: 'Báo cáo tuần', to: APP_ROUTES.learning, icon: FileBarChart2 },
	],
	Admin: [
		{ key: 'home', label: 'Tổng quan', to: APP_ROUTES.home, icon: Home },
		{ key: 'quizzes', label: 'Quản trị bộ đề', to: APP_ROUTES.adminQuizzes, icon: ShieldCheck },
		{ key: 'results', label: 'Quản trị kết quả', to: APP_ROUTES.adminResults, icon: FileBarChart2 },
		{ key: 'curriculum', label: 'Chương trình học', to: APP_ROUTES.adminCurriculum, icon: BookOpen },
	],
};

/**
 * Exact Mobile (390px) Fixed Bottom Tab Bar matrix (be-fe-integration-notes.md §8.1).
 */
export const MOBILE_TABS_BY_ROLE: Record<AppRole, NavItem[]> = {
	Student: [
		{ key: 'home', label: 'Trang chủ', to: APP_ROUTES.home, icon: Home },
		{ key: 'discover', label: 'Khám phá', to: APP_ROUTES.quizzesAll, icon: Compass },
		{ key: 'arcade', label: 'Arcade', to: APP_ROUTES.arcade, icon: Gamepad2 },
		{ key: 'assignments', label: 'Bài tập', to: APP_ROUTES.assignments, icon: ClipboardList },
		{ key: 'profile', label: 'Cá nhân', to: APP_ROUTES.settings, icon: UserCircle2 },
	],
	Parent: [
		{ key: 'home', label: 'Tổng quan', to: APP_ROUTES.home, icon: Home },
		{ key: 'family', label: 'Gia đình', to: APP_ROUTES.family, icon: Users },
		{ key: 'profile', label: 'Hồ sơ', to: APP_ROUTES.settings, icon: UserCircle2 },
	],
	Teacher: [
		{ key: 'home', label: 'Tổng quan', to: APP_ROUTES.home, icon: Home },
		{ key: 'classrooms', label: 'Lớp học', to: APP_ROUTES.classrooms, icon: Users },
		{ key: 'assignments', label: 'Bài tập', to: APP_ROUTES.assignments, icon: ClipboardList },
		{ key: 'studio', label: 'Studio', to: APP_ROUTES.studio, icon: PenSquare },
		{ key: 'live', label: 'Live', to: APP_ROUTES.hostPicker, icon: Radio },
	],
	Admin: [
		{ key: 'home', label: 'Tổng quan', to: APP_ROUTES.home, icon: Home },
		{ key: 'quizzes', label: 'Bộ đề', to: APP_ROUTES.adminQuizzes, icon: ShieldCheck },
		{ key: 'results', label: 'Kết quả', to: APP_ROUTES.adminResults, icon: FileBarChart2 },
		{ key: 'curriculum', label: 'Chương trình', to: APP_ROUTES.adminCurriculum, icon: BookOpen },
	],
};
