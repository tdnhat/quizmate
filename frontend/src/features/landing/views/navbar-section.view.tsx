import { LanguageControl } from '@/shared/ui/language-control';
import { Brand } from '@/shared/ui/brand';
import { Button } from '@/shared/ui/button';
import { APP_ROUTES as R } from '@/config/app-routes';
import { Link } from 'react-router-dom';
import { LANDING_MESSAGES as M } from '../configurations/messages.const';

export function NavbarSectionView({ isAuthenticated }: { isAuthenticated: boolean }) {
	return (
		<nav
			aria-label={M.main}
			className="flex items-center gap-2 border-b border-current/20 py-2 sm:gap-6 sm:py-4"
		>
			<Link to={R.landing} className="mr-auto inline-flex min-h-11 shrink-0 items-center">
				<Brand compact={!isAuthenticated} />
			</Link>
			<LanguageControl />
			<div className="flex items-center gap-2 text-sm font-semibold sm:gap-6">
				<a href="#features" className="hidden hover:underline md:block">
					{M.features}
				</a>
				{!isAuthenticated && (
					<Link
						to={R.login}
						className="inline-flex min-h-11 items-center hover:underline"
					>
						{M.login}
					</Link>
				)}
				<Button asChild variant="ghost" className="min-h-11 border border-current/30 px-2 hover:bg-white/10 sm:px-3">
					<Link to={isAuthenticated ? R.home : R.register}>
						{isAuthenticated ? M.home : M.register}
					</Link>
				</Button>
			</div>
		</nav>
	);
}
