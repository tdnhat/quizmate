import { Suspense } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { localize as t } from '@/lib/language';
import { Brand } from '@/shared/ui/brand';
import { LanguageControl } from '@/shared/ui/language-control';
import { PageLoader } from '@/shared/ui/page-loader';
import { Button } from '@/shared/ui/button';

export function AuthLayout() {
	const { pathname } = useLocation();
	const register = pathname === R.register;
	const upgrade = pathname === R.completeUpgrade;
	const logo = (
		<Link to={R.landing}>
			<Brand lightCyan />
		</Link>
	);
	return (
		<div className="flex min-h-dvh flex-col bg-background-default text-text-default">
			<header className="flex h-14 items-center justify-between gap-2 border-b bg-surface-default px-4 md:h-16 md:px-6">
				{logo}
				<div className="flex items-center gap-3">
					<LanguageControl />
					{!upgrade && (
						<Button
							asChild
							size="sm"
							variant="outline"
							className="hidden md:inline-flex"
						>
							<Link to={register ? R.login : R.register}>
								{register
									? t('Sign in', 'Đăng nhập')
									: t('Sign up free', 'Đăng ký miễn phí')}
							</Link>
						</Button>
					)}
				</div>
			</header>
			<main className="grid flex-1 place-items-center p-4 md:p-8">
				<div className="grid w-full min-w-0 place-items-center">
					<div
						className={
							(register
								? 'max-w-[36rem] lg:max-w-[34rem]'
								: upgrade
									? 'max-w-lg'
									: 'max-w-lg lg:max-w-[27.5rem]') +
							' w-full overflow-hidden rounded-(--radius-hero) border border-border-subtle bg-surface-default shadow-overlay'
						}
					>
						{!upgrade && (
							<div className="relative flex h-28 items-end md:h-36 lg:hidden">
								<img
									src="/light-cyan/study.png"
									alt=""
									className="absolute inset-0 size-full object-cover object-[center_37%]"
								/>
								<div className="relative w-full bg-linear-to-t from-brand-strong/95 to-transparent p-4 pt-10 text-text-on-brand md:p-6">
									<h1 className="type-h2">
										{register
											? t('Create an account', 'Đăng ký tài khoản')
											: t('Sign in', 'Đăng nhập')}
									</h1>
									{!register && (
										<p className="type-small">
											{t(
												'Continue learning on QuizMate',
												'Tiếp tục học tập trên QuizMate',
											)}
										</p>
									)}
								</div>
							</div>
						)}
						<Suspense fallback={<PageLoader />}>
							<Outlet />
						</Suspense>
					</div>
				</div>
			</main>
		</div>
	);
}
export default AuthLayout;
