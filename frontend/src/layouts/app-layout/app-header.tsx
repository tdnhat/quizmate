import { LanguageControl } from '@/shared/ui/language-control';
import { roleLabel } from '@/lib/language';
import { Button as ActionButton } from '@ui-sdk/react/button';
import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { useSession } from '@/shared/auth/use-session';
import { FolderOpen, LogOut, Plus, Settings } from '@/shared/icons';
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
	const initial = displayName.charAt(0).toUpperCase();
	const handleLogout = () => {
		clearSession();
		navigate(APP_ROUTES.login, { replace: true });
	};
	return (
		<header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-2 border-b border-border-default bg-surface px-3 shadow-raised md:gap-4 md:px-6">
			<Link
				className="mr-auto inline-flex min-h-11 items-center rounded-control focus-visible:ring-2 focus-visible:ring-focus-ring"
				to={isAuthenticated ? APP_ROUTES.home : APP_ROUTES.landing}
			>
				<Brand compact={!isAuthenticated || !!menu} />
			</Link>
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
					<Button asChild size="sm" className="hidden md:inline-flex">
						<Link to={APP_ROUTES.register}>{REGISTER_LABEL}</Link>
					</Button>
				</>
			) : (
				<>
					{pathname !== APP_ROUTES.library && (
						<Button
							type="button"
							size="sm"
							disabled={pathname === APP_ROUTES.quizCreate}
							onClick={() => navigate(APP_ROUTES.quizCreate)}
							className="hidden min-h-9 md:inline-flex"
						>
							<Plus aria-hidden="true" />
							{NAV_MESSAGES.createQuiz}
						</Button>
					)}
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<ActionButton
								type="button"
								aria-label={NAV_MESSAGES.account}
								className="relative flex size-11 cursor-pointer items-center justify-center rounded-full"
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
								<ThemeModeControl isCompact size="sm" className="rounded-none bg-transparent p-0" />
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
