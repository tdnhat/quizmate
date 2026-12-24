import { useMediaQuery as useHeaderMedia } from '@/shared/hooks/use-media-query';
import { activePersona } from '@/shared/auth/permissions';
import { LanguageControl } from '@/shared/ui/language-control';
import { localize, roleLabel } from '@/lib/language';
import { Button as ActionButton } from '@ui-sdk/react/button';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { useSession } from '@/shared/auth/use-session';
import { FolderOpen, LogOut, Menu, Search, SquarePen, Settings } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { JoinCodeForm } from '@/shared/ui/join-code-form';
import { Brand } from '@/shared/ui/brand';
import {
	buildLoginPath,
	buildNavGroups,
	LOGIN_LABEL,
	LOGOUT_LABEL,
	NAV_MESSAGES,
	REGISTER_LABEL,
	SETTINGS_LABEL,
} from './nav-groups';

export function AppHeader({
	menu,
	primary,
	studentHome = false,
	onOpenTabletMenu,
}: {
	studentHome?: boolean;
	menu?: ReactNode;
	primary?: ReactNode;
	onOpenTabletMenu?: () => void;
}) {
	const studentMobile = useHeaderMedia('(max-width: 767px)');
	const { user, isAuthenticated } = useSession();
	const navigate = useNavigate();
	const { pathname, search } = useLocation();
	const displayName = user?.displayName || user?.userName || '';
	const role = user ? activePersona(user) : null;
	const searchRef = useRef<HTMLInputElement>(null);
	const searchTrigger = useRef<HTMLButtonElement>(null);
	const [term, setTerm] = useState('');
	const [showSearch, setShowSearch] = useState(false);
	useEffect(() => {
		function onKey(event: KeyboardEvent) {
			if (event.defaultPrevented || document.querySelector('[aria-modal="true"]')) return;
			if (
				(event.ctrlKey || event.metaKey) &&
				event.key.toLowerCase() === 'k' &&
				!event.isComposing
			) {
				event.preventDefault();
				setShowSearch(true);
				requestAnimationFrame(() => {
					searchRef.current?.focus();
					searchRef.current?.select();
				});
			}
		}
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, []);
	const query = encodeURIComponent(term.trim());
	const destinations =
		user && term.trim()
			? buildNavGroups(user, false)
					.flatMap((g) => g.items)
					.filter((i) =>
						i.name.toLocaleLowerCase().includes(term.trim().toLocaleLowerCase()),
					)
					.slice(0, 4)
			: [];
	const normalized = term.trim();
	const room = /^[a-z0-9]{6}$/i.test(normalized)
		? APP_ROUTES.joinSession(normalized.toUpperCase())
		: undefined;
	const exact = destinations.find(
		(item) => item.name.toLocaleLowerCase() === normalized.toLocaleLowerCase(),
	);
	const quizSearch = APP_ROUTES.quizzesAll + '?search=' + query;
	// A six-letter word can be a subject or a room. Leave joining it explicit.
	const defaultPath = exact?.path ?? (room && /[0-9]/.test(normalized) ? room : quizSearch);
	const searchLabel = localize(
		'Search pages, subjects, quizzes or room codes',
		'Tìm trang, môn học, đề thi, mã phòng…',
	);
	return (
		<header
			className={
				'fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-2 border-b border-border-subtle bg-surface-default px-3 md:h-16 md:gap-4 md:px-6 ' +
				(studentHome ? 'md:left-[72px] lg:left-64' : '')
			}
		>
			{onOpenTabletMenu && (
				<Button
					variant="ghost"
					size="icon"
					type="button"
					className="hidden size-11 md:max-xl:inline-flex"
					aria-label={localize('Open navigation menu', 'Mở menu điều hướng')}
					onClick={onOpenTabletMenu}
				>
					<Menu aria-hidden="true" className="size-5" />
				</Button>
			)}
			{(!studentHome || studentMobile) && (
				<Link
					className="mr-auto inline-flex min-h-11 lg:mr-0 lg:w-auto gap-3 xl:min-w-fit items-center rounded-control focus-visible:ring-2 focus-visible:ring-focus-ring"
					to={isAuthenticated ? APP_ROUTES.home : APP_ROUTES.landing}
				>
					<Brand compact={!studentHome} lightCyan />
					{role && !studentHome && (
						<span
							className={
								'hidden sm:block rounded-full px-2.5 py-1 type-caption ' +
								(role === 'Parent'
									? 'bg-warning-subtle text-warning-foreground'
									: role === 'Student'
										? 'bg-success-subtle text-success-foreground'
										: 'bg-brand-subtle text-brand-on-subtle')
							}
						>
							{roleLabel(role)}
						</span>
					)}
				</Link>
			)}
			{primary}
			<Button
				variant="secondary"
				size="icon"
				ref={searchTrigger}
				type="button"
				className={studentHome ? 'size-11 md:hidden' : 'size-11 lg:hidden'}
				aria-label={searchLabel}
				aria-expanded={showSearch}
				onClick={() => {
					setShowSearch(true);
					requestAnimationFrame(() => searchRef.current?.focus());
				}}
			>
				<Search aria-hidden="true" />
			</Button>
			<form
				role="search"
				className={
					'relative mr-auto min-w-0 max-w-96 flex-1 items-center lg:flex ' +
					(studentHome ? 'md:flex ' : '') +
					(showSearch
						? 'flex max-lg:absolute max-lg:inset-x-2 max-lg:top-full max-lg:max-w-none max-lg:bg-surface max-lg:py-2'
						: 'hidden')
				}
				onBlur={(e) => {
					if (!e.currentTarget.contains(e.relatedTarget)) setShowSearch(false);
				}}
				onKeyDown={(e) => {
					if (e.nativeEvent.isComposing) return;
					if (e.key === 'Escape') {
						const target = searchTrigger.current?.offsetWidth
							? searchTrigger
							: searchRef;
						target.current?.focus();
						setShowSearch(false);
						return;
					}
					if (!query || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
					e.preventDefault();
					const form = e.currentTarget;
					const direction = e.key === 'ArrowDown' ? 1 : -1;
					const move = () => {
						const links = Array.from(form.querySelectorAll('a'));
						const index = links.findIndex((link) => link === document.activeElement);
						const next =
							index < 0 && direction < 0 ? links.length - 1 : index + direction;
						(links[next] ?? searchRef.current)?.focus();
					};
					if (showSearch) move();
					else {
						setShowSearch(true);
						requestAnimationFrame(move);
					}
				}}
				onSubmit={(e) => {
					e.preventDefault();
					if (!query) return;
					setShowSearch(false);
					navigate(defaultPath);
				}}
			>
				<Search aria-hidden="true" className="absolute left-3 size-4 text-text-muted" />
				<input
					ref={searchRef}
					type="search"
					aria-label={searchLabel}
					placeholder={searchLabel}
					className="h-10 min-w-0 w-full rounded-control border border-border-control bg-surface-subtle pl-9 pr-16 text-sm placeholder:text-text-muted"
					value={term}
					onFocus={() => setShowSearch(true)}
					onChange={(e) => {
						setTerm(e.target.value);
						setShowSearch(true);
					}}
				/>
				<kbd className="pointer-events-none absolute right-2 max-lg:hidden rounded border px-1 text-xs text-text-muted">
					Ctrl+K
				</kbd>
				{showSearch && query && (
					<div
						className="absolute inset-x-0 top-full z-10 mt-2 grid max-h-[65vh] overflow-y-auto rounded-(--radius-overlay) border border-border-control bg-popover p-2 text-sm shadow-overlay"
						onClick={() => setShowSearch(false)}
					>
						{destinations.map((item) => (
							<Link
								className="rounded-control p-3 hover:bg-surface-muted"
								key={item.path}
								to={item.path}
							>
								{item.name}
							</Link>
						))}
						<Link
							className="rounded-control p-3 hover:bg-surface-muted"
							to={quizSearch}
						>
							{localize('Quizzes', 'Bài trắc nghiệm')}
						</Link>
						<Link
							className="rounded-control p-3 hover:bg-surface-muted"
							to={APP_ROUTES.subjects + '?search=' + query}
						>
							{localize('Subjects', 'Môn học')}
						</Link>
						{room && (
							<Link className="rounded-control p-3 hover:bg-surface-muted" to={room}>
								{localize('Join room', 'Tham gia phòng')}
							</Link>
						)}
					</div>
				)}
			</form>
			{role === 'Parent' ? (
				<Link className="hidden md:block text-sm font-medium" to={APP_ROUTES.family}>
					{localize('Family reports', 'Báo cáo gia đình')}
				</Link>
			) : role === 'Teacher' ? (
				<Link
					className="hidden md:block rounded-full border border-border-control px-3 py-2 text-sm font-medium hover:bg-surface-muted"
					to={APP_ROUTES.hostPicker}
				>
					{localize('Host a quiz', 'Chọn đề tạo phòng')}
				</Link>
			) : role === 'Student' && pathname === APP_ROUTES.home ? (
				<Button variant="outline" asChild size="sm">
					<Link to="#join">{localize('Join Live', 'Vào Live')}</Link>
				</Button>
			) : (
				<JoinCodeForm
					compact
					className={!user ? 'hidden lg:flex' : 'hidden md:flex'}
					onJoin={(code) => navigate(APP_ROUTES.joinSession(code))}
				/>
			)}
			{!isAuthenticated && <LanguageControl />}
			{!isAuthenticated ? (
				<>
					<Button asChild size="sm" variant="secondary" className="max-md:min-h-11">
						<Link to={buildLoginPath(pathname, search)}>{LOGIN_LABEL}</Link>
					</Button>
					<Button asChild size="sm" variant="outline" className="hidden md:inline-flex">
						<Link to={APP_ROUTES.register}>{REGISTER_LABEL}</Link>
					</Button>
				</>
			) : (
				<>
					{(role === 'Teacher' || role === 'Admin') &&
						pathname !== APP_ROUTES.quizCreate && (
							<Button
								type="button"
								size="sm"
								variant={pathname === APP_ROUTES.learning ? 'default' : 'outline'}
								onClick={() => navigate(APP_ROUTES.quizCreate)}
								className={
									pathname === APP_ROUTES.learning
										? 'hidden min-h-9 md:inline-flex'
										: 'hidden min-h-9 border-brand/60 bg-brand-subtle text-brand-on-subtle md:inline-flex'
								}
							>
								<SquarePen aria-hidden="true" />
								{localize('Open Studio', 'Vào Studio')}
							</Button>
						)}
					<Link
						className="hidden size-9 shrink-0 items-center justify-center rounded-control hover:bg-surface-muted xl:flex"
						aria-label={SETTINGS_LABEL}
						to={APP_ROUTES.settings}
					>
						<Settings aria-hidden="true" className="size-4" />
					</Link>
					<span
						className={
							primary
								? 'hidden 2xl:block max-w-36 truncate text-sm font-medium'
								: 'hidden xl:block max-w-36 truncate text-sm font-medium'
						}
					>
						{displayName}
					</span>
					<AccountMenu />
				</>
			)}
			{menu}
		</header>
	);
}

export function AccountMenu() {
	const [hasAvatarError, setHasAvatarError] = useState(false);
	const { user, clearSession } = useSession();
	const navigate = useNavigate();
	const displayName = user?.displayName || user?.userName || '';
	const initial = displayName.slice(0, 2).toUpperCase();
	const avatarUrl = user?.avatarUrl;
	const role = user ? activePersona(user) : null;
	const handleLogout = () => {
		clearSession();
		navigate(APP_ROUTES.login, { replace: true });
	};
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<ActionButton
					type="button"
					aria-label={NAV_MESSAGES.account}
					className="relative flex size-11 cursor-pointer items-center justify-center rounded-full after:absolute after:right-1 after:bottom-1 after:size-2.5 after:rounded-full after:border-2 after:border-background after:bg-success"
				>
					{!hasAvatarError && avatarUrl ? (
						<img
							src={avatarUrl}
							alt=""
							className="h-8 w-8 rounded-full object-cover"
							onError={() => setHasAvatarError(true)}
						/>
					) : (
						<div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-subtle text-sm font-semibold text-brand">
							{initial}
						</div>
					)}
				</ActionButton>
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align="end"
				className="w-64 rounded-(--radius-overlay) border-border-control p-2"
			>
				<div className="flex items-center px-3 py-2">
					<div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-subtle text-sm font-semibold text-brand">
						{initial}
					</div>
					<div className="truncate px-3 py-1 text-sm font-semibold text-text-primary">
						{displayName}
						{role && (
							<span className="block text-xs font-normal text-text-secondary">
								{roleLabel(role)}
							</span>
						)}
					</div>
				</div>
				<DropdownMenuSeparator />
				<DropdownMenuItem onSelect={() => navigate(APP_ROUTES.settings)}>
					<Settings className="mr-2 h-4 w-4 text-brand" aria-hidden="true" />
					<span>{SETTINGS_LABEL}</span>
				</DropdownMenuItem>
				<DropdownMenuItem onSelect={() => navigate(APP_ROUTES.library)}>
					<FolderOpen className="mr-2 h-4 w-4 text-brand" aria-hidden="true" />
					<span>{NAV_MESSAGES.myQuizzes}</span>
				</DropdownMenuItem>
				<DropdownMenuSeparator />
				<div className="px-2 py-1.5">
					<LanguageControl />
				</div>
				<DropdownMenuSeparator />
				<DropdownMenuItem onSelect={handleLogout} className="text-danger focus:text-danger">
					<LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
					<span>{LOGOUT_LABEL}</span>
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
