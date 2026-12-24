import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { localize as t } from '@/lib/language';

import { Brand } from '@/shared/ui/brand';
import { Button } from '@/shared/ui/button';

import { UI_MESSAGES as M } from '@/shared/ui/ui-messages.const';

export function SystemPage({ code }: { code: 403 | 404 }) {
	const navigate = useNavigate();
	const heading = useRef<HTMLHeadingElement>(null);
	useEffect(() => heading.current?.focus(), [code]);
	const forbidden = code === 403;

	const copy = forbidden ? M.forbidden : M.notFound;
	return (
		<div className="flex min-h-dvh flex-col bg-background-default">
			<header className="flex h-14 items-center border-b bg-surface-default px-4 md:h-16 md:px-8">
				<Link to={R.landing}>
					<Brand lightCyan />
				</Link>
			</header>
			<main className="grid flex-1 place-items-center p-4">
				<section className="grid w-full max-w-md overflow-hidden rounded-(--radius-hero) border border-border-subtle bg-surface-default shadow-overlay max-md:rounded-container lg:max-w-2xl lg:grid-cols-[5fr_7fr]">
					<div className="relative h-40 md:h-48 lg:h-auto lg:min-h-[300px]">
						<img
							alt=""
							className="absolute inset-0 size-full object-cover"
							src={forbidden ? '/light-cyan/forbidden.png' : '/light-cyan/lost.png'}
						/>
					</div>
					<div className="flex flex-col items-center justify-center gap-4 p-5 text-center md:p-7 lg:items-start lg:p-8 lg:text-left">
						<span
							className={
								'rounded-full px-3 py-1 font-mono text-xs font-semibold ' +
								(forbidden
									? 'bg-danger-subtle text-danger-hover'
									: 'bg-brand-subtle text-brand-on-subtle')
							}
						>
							HTTP {code} · {forbidden ? 'Forbidden' : 'Not Found'}
						</span>
						<h1
							ref={heading}
							tabIndex={-1}
							className="type-h2 outline-none! lg:type-h1 lg:tracking-tight"
						>
							{forbidden ? t('Access denied', 'Không có quyền truy cập') : copy.title}
						</h1>
						<p className="text-text-subtle">{copy.message}</p>
						<div className="mt-2 flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
							{forbidden ? (
								<>
									<Button
										className="min-h-11 md:flex-1 lg:flex-none"
										variant="outline"
										onClick={() => navigate(-1)}
									>
										{M.common.goBack}
									</Button>
									<Button asChild className="min-h-11 md:flex-1 lg:flex-none">
										<Link to={R.landing}>{M.common.goHome}</Link>
									</Button>
								</>
							) : (
								<>
									<Button asChild className="min-h-11 md:flex-1 lg:flex-none">
										<Link to={R.landing}>{M.common.goHome}</Link>
									</Button>
									<Button
										variant="outline"
										className="min-h-11 md:flex-1 lg:flex-none"
										asChild
									>
										<Link to={R.quizzes}>
											{t('Explore quizzes', 'Khám phá bộ đề')}
										</Link>
									</Button>
								</>
							)}
						</div>
					</div>
				</section>
			</main>
		</div>
	);
}
