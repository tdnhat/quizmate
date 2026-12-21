import { LanguageControl } from '@/shared/ui/language-control';
import { localize, roleLabel } from '@/lib/language';
import { Button as ActionButton } from '@ui-sdk/react/button';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { useSession } from '@/shared/auth/use-session';
import { FolderOpen, LogOut, Search, SquarePen, Settings } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { JoinCodeForm } from '@/shared/ui/join-code-form';
import { ThemeModeControl } from '@/shared/ui/theme-mode-control';
import { Brand } from '@/shared/ui/brand';
import {
	buildLoginPath,
	LOGIN_LABEL,
	LOGOUT_LABEL,
	NAV_MESSAGES,
	REGISTER_LABEL,
	SETTINGS_LABEL,
} from './nav-groups';

export function AppHeader({ menu }: { menu?: ReactNode }) {
	const [hasAvatarError, setHasAvatarError] = useState(false);
	const { user, isAuthenticated, clearSession } = useSession();
	const navigate = useNavigate();
	const { pathname, search } = useLocation();
	const displayName = user?.displayName || user?.userName || '';
	const avatarUrl = user?.avatarUrl;
	const initial = displayName.slice(0, 2).toUpperCase();
	const searchRef = useRef<HTMLInputElement>(null);
	const [term, setTerm] = useState('');
	const [showSearch, setShowSearch] = useState(false);
	useEffect(() => {
		function onKey(event: KeyboardEvent) {
			if (event.defaultPrevented || document.querySelector('[aria-modal="true"]')) return;
			if (
				(event.ctrlKey || event.metaKey) &&
				event.key.toLowerCase() === 'k' &&
				searchRef.current?.offsetWidth
			) {
				event.preventDefault();
				setShowSearch(true);
				searchRef.current.focus();
				searchRef.current.select();
			}
		}
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, []);
	const query = encodeURIComponent(term.trim());
	const searchLabel = localize(
		'Search subjects, quizzes or room codes',
		'Tìm môn học, bài trắc nghiệm, phòng thi…',
	);
	const handleLogout = () => {
		clearSession();
		navigate(APP_ROUTES.login, { replace: true });
	};
	return (
		<header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-2 border-b border-border-default bg-surface dark:bg-background-sunken px-3 shadow-raised md:gap-4 md:px-6">
			<Link
				className="mr-auto inline-flex min-h-11 lg:mr-0 lg:w-44 items-center rounded-control focus-visible:ring-2 focus-visible:ring-focus-ring"
				to={isAuthenticated ? APP_ROUTES.home : APP_ROUTES.landing}
			>
				<Brand compact={!isAuthenticated || !!menu} />
			</Link>
			<form
				role="search"
				className="relative mr-auto hidden min-w-0 max-w-md flex-1 items-center lg:flex"
				onBlur={(e) => {
					if (!e.currentTarget.contains(e.relatedTarget)) setShowSearch(false);
				}}
				onKeyDown={(e) => {
					if (e.key === 'Escape') setShowSearch(false);
				}}
				onSubmit={(e) => {
					e.preventDefault();
					if (!query) return;
					setShowSearch(false);
					navigate(APP_ROUTES.quizzesAll + '?search=' + query);
				}}
			>
				<Search aria-hidden="true" className="absolute left-3 size-4 text-text-muted" />
				<input
					ref={searchRef}
					type="search"
					aria-label={searchLabel}
					placeholder={searchLabel}
					className="h-9 min-w-0 w-full rounded-control border border-border-default bg-surface pl-9 pr-16 text-sm placeholder:text-text-muted"
					value={term}
					onFocus={() => setShowSearch(true)}
					onChange={(e) => {
						setTerm(e.target.value);
						setShowSearch(true);
					}}
				/>
				<kbd className="pointer-events-none absolute right-2 rounded border px-1 text-xs text-text-muted">
					Ctrl+K
				</kbd>
				{showSearch && query && (
					<div
						className="absolute inset-x-0 top-full z-10 mt-2 grid rounded-container border bg-popover p-1 text-sm shadow-overlay"
						onClick={() => setShowSearch(false)}
					>
						<Link
							className="rounded-control p-3 hover:bg-surface-muted"
							to={APP_ROUTES.quizzesAll + '?search=' + query}
						>
							{localize('Quizzes', 'Bài trắc nghiệm')}
						</Link>
						<Link
							className="rounded-control p-3 hover:bg-surface-muted"
							to={APP_ROUTES.subjects + '?search=' + query}
						>
							{localize('Subjects', 'Môn học')}
						</Link>
						{/^[a-z0-9]{6}$/i.test(term.trim()) && (
							<Link
								className="rounded-control p-3 hover:bg-surface-muted"
								to={APP_ROUTES.joinSession(term.trim().toUpperCase())}
							>
								{localize('Join room', 'Tham gia phòng')}
							</Link>
						)}
					</div>
				)}
			</form>
			<JoinCodeForm
				compact
				className="hidden md:flex"
				onJoin={(code) => navigate(APP_ROUTES.joinSession(code))}
			/>
			{!isAuthenticated && <LanguageControl />}
			{!isAuthenticated ? (
				<>
					<Button asChild size="sm" variant="ghost" className="max-md:min-h-11">
						<Link to={buildLoginPath(pathname, search)}>{LOGIN_LABEL}</Link>
					</Button>
					<Button asChild size="sm" variant="outline" className="hidden md:inline-flex">
						<Link to={APP_ROUTES.register}>{REGISTER_LABEL}</Link>
					</Button>
				</>
			) : (
				<>
					{pathname !== APP_ROUTES.quizCreate && (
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
						<DropdownMenuContent align="end" className="w-56">
							<div className="flex items-center px-3 py-2">
								<div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-subtle text-sm font-semibold text-brand">
									{initial}
								</div>
								<div className="truncate px-3 py-1 text-sm font-semibold text-text-primary">
									{displayName}
									{user?.defaultPersona && (
										<span className="block text-xs font-normal text-text-secondary">
											{roleLabel(user.defaultPersona)}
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
								<FolderOpen
									className="mr-2 h-4 w-4 text-brand"
									aria-hidden="true"
								/>
								<span>{NAV_MESSAGES.myQuizzes}</span>
							</DropdownMenuItem>
							<DropdownMenuSeparator />
							<div className="px-2 py-1.5">
								<ThemeModeControl
									isCompact
									size="sm"
									className="rounded-none bg-transparent p-0"
								/>
								<LanguageControl />
							</div>
							<DropdownMenuSeparator />
							<DropdownMenuItem
								onSelect={handleLogout}
								className="text-danger focus:text-danger"
							>
								<LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
								<span>{LOGOUT_LABEL}</span>
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</>
			)}
			{menu}
		</header>
	);
}
