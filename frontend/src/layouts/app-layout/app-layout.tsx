import { AdminLayout } from './admin-layout';
import { localize as t } from '@/lib/language';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { activePersona } from '@/shared/auth/permissions';
import { type CSSProperties, Suspense, useEffect, useState } from 'react';
import { APP_ROUTES } from '@/config/app-routes';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { useSession } from '@/shared/auth/use-session';
import { useIsMobile, useMediaQuery } from '@/shared/hooks/use-media-query';
import { PageLoader } from '@/shared/ui/page-loader';
import { SidebarProvider } from '@/shared/ui/sidebar';
import { AppHeader, AccountMenu } from './app-header';
import { MobileNavigation, TabletDrawer } from './mobile-navigation';
import { Brand } from '@/shared/ui/brand';
import { NAV_MESSAGES, buildNavGroups } from './nav-groups';
import { NavigationRail } from './navigation-rail';
import { SkeletonShell } from './skeleton-shell';

const SIDEBAR_STATE_KEY = 'quizmate-sidebar-state';

export function AppLayout() {
	const { isLoading, isSessionPaused, user } = useSession();
	const { pathname, hash } = useLocation();
	const horizontal = !user || ['Student', 'Parent'].includes(activePersona(user));
	const mobile = useIsMobile();
	const bottom = mobile && !!user;
	const tablet = useMediaQuery('(min-width: 768px) and (max-width: 1279px)');
	const [tabletOpen, setTabletOpen] = useState(false);
	const [desktopOpen, setDesktopOpen] = useState(() => {
		try {
			const saved = window.localStorage.getItem(SIDEBAR_STATE_KEY);
			return saved !== null ? saved === 'open' : true;
		} catch {
			return true;
		}
	});

	useEffect(() => {
		if (!tablet) setTabletOpen(false);
	}, [tablet]);

	if (isLoading || isSessionPaused) return <SkeletonShell />;
	if (
		pathname === APP_ROUTES.home &&
		hash === '#setup' &&
		user &&
		activePersona(user) === 'Student' &&
		!user.studentProfile?.gradeId &&
		!user.studentProfile?.onboardingDismissed
	)
		return (
			<Suspense fallback={<PageLoader />}>
				<Outlet />
			</Suspense>
		);
	if (
		user &&
		isAdmin(user) &&
		((pathname === APP_ROUTES.home && activePersona(user) === 'Admin') ||
			pathname.startsWith('/admin/'))
	)
		return <AdminLayout />;
	const catalog =
		pathname === APP_ROUTES.questionBank ||
		pathname.startsWith(APP_ROUTES.questionBank + '/') ||
		pathname === APP_ROUTES.hostPicker ||
		/^\/quiz-sessions\/\d+\/report\/?$/.test(pathname) ||
		pathname === APP_ROUTES.subjects ||
		pathname.startsWith('/subjects/') ||
		pathname === APP_ROUTES.quizzesAll ||
		/^\/quizzes\/(?:\d+|by-slug\/[^/]+)\/?$/.test(pathname) ||
		/^\/quizzes\/\d+\/reviews\/\d+\/?$/.test(pathname);
	if (catalog)
		return (
			<main id="main-content" className="min-h-dvh bg-background-default">
				<Suspense fallback={<PageLoader />}>
					<Outlet />
				</Suspense>
			</main>
		);
	const library = pathname === APP_ROUTES.library;
	const family = pathname === APP_ROUTES.family;
	const settings = pathname === APP_ROUTES.settings;
	const parentHome = pathname === APP_ROUTES.home && user && activePersona(user) === 'Parent';
	const teacherHome = pathname === APP_ROUTES.home && user && activePersona(user) === 'Teacher';
	const classroomDetail = /^\/(assignments|classrooms)\/\d+/.test(pathname);
	const classroomPage = /^\/(classrooms|assignments|submissions)(\/|$)/.test(pathname);
	if (user && (library || settings || family || parentHome || teacherHome || classroomPage)) {
		const familyAccess = hasRole(user, 'Student') || hasRole(user, 'Parent') || isAdmin(user);
		const links: string[][] = teacherHome
			? [
					[APP_ROUTES.home, t('Overview', 'Tổng quan')],
					[APP_ROUTES.classrooms, t('Classes', 'Lớp học')],
					[APP_ROUTES.submissions, t('Submissions', 'Bài nộp')],
					[APP_ROUTES.hostPicker, t('Live rooms', 'Phòng thi Live')],
					[APP_ROUTES.questionBank, t('Question bank', 'Ngân hàng câu hỏi')],
				]
			: classroomPage
				? [
						[APP_ROUTES.home, t('Home', 'Trang chủ')],
						[APP_ROUTES.classrooms, t('Classes', 'Lớp học')],
						...(hasRole(user, 'Teacher') || isAdmin(user)
							? [[APP_ROUTES.submissions, t('Submissions', 'Bài nộp')]]
							: []),
					]
				: library
					? [
							[APP_ROUTES.quizzes, t('Explore', 'Khám phá')],
							[APP_ROUTES.library, t('Library', 'Thư viện')],
							...(hasRole(user, 'Student')
								? [[APP_ROUTES.learning, t('Skills', 'Bản đồ kỹ năng')]]
								: []),
						]
					: parentHome
						? [
								[APP_ROUTES.home, t('Overview', 'Tổng quan')],
								[APP_ROUTES.family, t('Family', 'Gia đình')],
								[
									APP_ROUTES.home + '#weekly-reports',
									t('Weekly reports', 'Báo cáo tuần'),
								],
							]
						: [
								[APP_ROUTES.home, t('Home', 'Trang chủ')],
								...(family
									? [
											[
												APP_ROUTES.settings,
												t('Profile settings', 'Cài đặt hồ sơ'),
											],
										]
									: familyAccess
										? [
												[
													APP_ROUTES.family,
													t('Family links', 'Liên kết gia đình'),
												],
											]
										: []),
							];
		return (
			<div
				className={cn(
					'min-h-dvh bg-background-default',
					(library || teacherHome) && 'md:max-lg:pl-[72px]',
				)}
			>
				{!classroomDetail && (
					<header
						className={cn(
							'border-b bg-surface',
							(library || teacherHome) &&
								'md:max-lg:fixed md:max-lg:overflow-y-auto md:max-lg:inset-y-0 md:max-lg:left-0 md:max-lg:w-[72px] md:max-lg:border-r',
						)}
					>
						<div
							className={cn(
								'mx-auto flex min-h-14 max-w-[1264px] items-center gap-3 px-4 sm:px-6 lg:min-h-20',
								(library || teacherHome) &&
									'md:max-lg:flex-col md:max-lg:px-2 md:max-lg:py-4',
							)}
						>
							<Link
								className={library || teacherHome ? 'md:max-lg:mx-auto' : ''}
								to={APP_ROUTES.home}
							>
								<Brand lightCyan compact={Boolean(library || teacherHome)} />
							</Link>
							{(library || teacherHome) && (
								<nav className="hidden md:max-lg:grid gap-2">
									{buildNavGroups(user)
										.flatMap((g) => g.items)
										.map((item) => (
											<Link
												key={item.path}
												to={item.path}
												title={item.name}
												aria-label={item.name}
												aria-current={
													item.path === pathname ? 'page' : undefined
												}
												className="grid size-11 place-items-center rounded-control hover:bg-surface-subtle aria-[current=page]:bg-brand-subtle"
											>
												<item.icon className="size-5" />
											</Link>
										))}
								</nav>
							)}
							<nav
								className={cn(
									'items-center gap-1 type-small font-semibold',
									library || teacherHome || parentHome
										? 'hidden lg:flex'
										: 'ml-auto flex',
								)}
							>
								{links.map(([to, label]) => (
									<Link
										key={to}
										to={to}
										className="whitespace-nowrap rounded-full px-2 lg:px-4 py-2 first:max-sm:hidden hover:bg-surface-subtle aria-[current=page]:bg-brand-subtle aria-[current=page]:text-brand-strong"
										aria-current={pathname + hash === to ? 'page' : undefined}
									>
										{label}
									</Link>
								))}
							</nav>
							<div
								className={cn(
									'flex items-center gap-1',
									!settings && !family && 'ml-auto',
									(library || teacherHome) && 'md:max-lg:mx-auto',
								)}
							>
								{teacherHome && (
									<Link
										className="whitespace-nowrap rounded-control bg-brand-strong px-3 py-2 text-center type-small text-white md:max-lg:px-2 md:max-lg:text-xs"
										to={APP_ROUTES.quizCreate}
									>
										{t('New quiz', 'Tạo đề')}
									</Link>
								)}
								<AccountMenu />
								{parentHome && (
									<span className="max-w-28 truncate type-small font-semibold">
										{user.displayName || user.userName}
									</span>
								)}
							</div>
						</div>
					</header>
				)}
				<main
					id="main-content"
					tabIndex={-1}
					className={cn(
						'mx-auto min-w-0 px-4 pt-5 pb-28 sm:px-6 md:pb-12 lg:pt-8',
						settings
							? 'max-w-[1008px]'
							: family && !hasRole(user, 'Parent')
								? 'max-w-[1008px]'
								: 'max-w-[1264px]',
					)}
				>
					<Suspense fallback={<PageLoader />}>
						<Outlet />
					</Suspense>
				</main>
				{mobile && !classroomDetail && <MobileNavigation />}
			</div>
		);
	}
	const studyPage =
		pathname === APP_ROUTES.learning || /^\/quizzes\/\d+\/results\/\d+$/.test(pathname);
	if ((studyPage || pathname === APP_ROUTES.home) && user && activePersona(user) === 'Student') {
		const items = buildNavGroups(user).flatMap((group) => group.items);
		return (
			<div className="min-h-dvh bg-background-default md:pl-[72px] lg:pl-64">
				<aside className="fixed inset-y-0 left-0 z-40 hidden w-[72px] flex-col gap-5 overflow-y-auto border-r bg-surface-default p-3 md:flex lg:w-64 lg:p-5">
					<Link to={APP_ROUTES.home} className="hidden lg:block">
						<Brand lightCyan />
					</Link>
					<Link
						aria-label="QuizMate"
						className="grid size-11 place-items-center rounded-control bg-brand-strong type-h3 text-text-on-brand lg:hidden"
						to={APP_ROUTES.home}
					>
						Q
					</Link>
					<nav aria-label={NAV_MESSAGES.main} className="grid gap-1">
						{items.map((item) => (
							<Link
								key={item.path}
								aria-label={item.name}
								title={item.name}
								aria-current={item.path === pathname ? 'page' : undefined}
								className="flex min-h-11 items-center justify-center gap-3 rounded-control px-3 text-sm font-semibold hover:bg-surface-subtle aria-[current=page]:bg-brand-subtle aria-[current=page]:text-brand-strong lg:justify-start"
								to={item.path}
							>
								<item.icon className="size-5 shrink-0" />
								<span className="hidden lg:block">{item.name}</span>
							</Link>
						))}
					</nav>
					<Link
						to={APP_ROUTES.settings}
						className="mt-auto flex items-center gap-2 rounded-control lg:border lg:bg-surface-subtle lg:p-3"
					>
						<span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-subtle text-brand-strong">
							{(user.displayName || user.userName || 'Q').slice(0, 1)}
						</span>
						<strong className="hidden truncate type-small lg:block">
							{user.displayName || user.userName}
						</strong>
					</Link>
				</aside>
				{!studyPage && <AppHeader studentHome />}
				<main
					id="main-content"
					tabIndex={-1}
					className={
						studyPage
							? 'mx-auto max-w-[1200px] px-4 pb-28 md:px-6 lg:px-10'
							: 'mx-auto max-w-[1200px] px-4 pt-20 pb-28 md:px-6 md:pt-24 md:pb-10 lg:px-10'
					}
				>
					<Suspense fallback={<PageLoader />}>
						<Outlet />
					</Suspense>
				</main>
				{mobile && <MobileNavigation />}
			</div>
		);
	}
	const open = !tablet && desktopOpen;
	const handleOpenChange = (isOpen: boolean) => {
		if (tablet) {
			setTabletOpen(isOpen);
			return;
		}
		setDesktopOpen(isOpen);
		try {
			window.localStorage.setItem(SIDEBAR_STATE_KEY, isOpen ? 'open' : 'closed');
		} catch {
			// Ignore storage errors
		}
	};

	return (
		<div className="flex min-h-screen flex-col">
			<a
				href="#main-content"
				className="fixed top-2 left-2 z-[60] -translate-y-[150%] rounded-control bg-brand-default px-4 py-2 text-text-on-brand focus:translate-y-0 focus:ring-2 focus:ring-focus-ring"
			>
				{NAV_MESSAGES.skip}
			</a>
			<AppHeader
				primary={
					horizontal && user && !mobile && !tablet ? (
						<MobileNavigation horizontal />
					) : undefined
				}
				menu={(mobile || horizontal) && !user ? <MobileNavigation compact /> : undefined}
				onOpenTabletMenu={tablet && !horizontal ? () => setTabletOpen(true) : undefined}
			/>
			{tablet && !horizontal && (
				<TabletDrawer open={tabletOpen} onOpenChange={setTabletOpen} />
			)}
			<SidebarProvider
				style={
					{
						'--sidebar-width': '16rem',
						'--sidebar-width-icon': '4.5rem',
					} as CSSProperties
				}
				open={open}
				onOpenChange={handleOpenChange}
			>
				<div className="flex min-h-screen w-full overflow-hidden bg-surface-subtle pt-14 md:pt-16">
					{!horizontal && <NavigationRail />}
					<div className="flex min-w-0 flex-1 flex-col overflow-hidden">
						<main
							id="main-content"
							tabIndex={-1}
							className={cn(
								'w-full min-w-0 max-w-full flex-1 overflow-y-auto scroll-py-4 bg-background-default px-page-x-mobile py-stack-lg md:px-stack-lg lg:px-7 lg:pt-8',
								bottom &&
									'scroll-pb-[calc(6rem+env(safe-area-inset-bottom))] pb-[calc(6rem+env(safe-area-inset-bottom))]',
							)}
						>
							<div className="page-data">
								{horizontal && user && tablet && <MobileNavigation horizontal />}
								<Suspense fallback={<PageLoader />}>
									<Outlet />
								</Suspense>
							</div>
						</main>
					</div>
				</div>
			</SidebarProvider>
			{bottom && <MobileNavigation />}
		</div>
	);
}

export default AppLayout;
