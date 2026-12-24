import { localize } from '@/lib/language';
import { ArrowRight } from '@/shared/icons';

import { Brand } from '@/shared/ui/brand';
import { Button } from '@/shared/ui/button';
import { APP_ROUTES as R } from '@/config/app-routes';
import { Link } from 'react-router-dom';
import { LANDING_MESSAGES as M } from '../configurations/messages.const';

export function NavbarSectionView({ isAuthenticated }: { isAuthenticated: boolean }) {
	return (
		<nav
			aria-label={M.main}
			className="mx-auto flex h-16 max-w-[76.5rem] items-center justify-between gap-3 px-4 md:h-[72px] md:gap-6 md:px-6"
		>
			<div className="flex min-w-0 items-center gap-6 lg:gap-8">
				<Link to={R.landing} className="inline-flex min-h-11 shrink-0 items-center">
					<Brand lightCyan />
				</Link>
				<div className="hidden items-center gap-6 text-sm font-semibold text-text-subtle lg:flex lg:gap-7">
					<Link to={R.landing} className="transition-colors hover:text-brand-default">
						{M.home}
					</Link>
					<Link
						to={R.subjects}
						className="hidden transition-colors hover:text-brand-default lg:inline"
					>
						{M.subjects}
					</Link>
					<a href="#catalog" className="transition-colors hover:text-brand-default">
						{localize('Featured quizzes', 'Bộ đề nổi bật')}
					</a>
					<a href="#features" className="transition-colors hover:text-brand-default">
						{localize('How it works', 'Quy trình học')}
					</a>
				</div>
			</div>
			<div className="flex shrink-0 items-center gap-2 whitespace-nowrap sm:gap-2.5">
				{!isAuthenticated && (
					<Button asChild variant="outline" size="sm" className="min-h-10 px-4">
						<Link to={R.login}>{M.login}</Link>
					</Button>
				)}
				<Button asChild size="sm" className="hidden min-h-10 px-4 sm:inline-flex sm:px-5">
					<Link to={isAuthenticated ? R.home : R.register}>
						{isAuthenticated ? M.home : localize('Start free', 'Bắt đầu miễn phí')}
						{!isAuthenticated && (
							<ArrowRight className="size-4 shrink-0" aria-hidden="true" />
						)}
					</Link>
				</Button>
			</div>
		</nav>
	);
}
