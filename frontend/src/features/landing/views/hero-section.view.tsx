import { Link } from 'react-router-dom';
import { MoveRight, Radio } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { JoinCodeForm } from '@/shared/ui/join-code-form';
import { LANDING_MESSAGES as M } from '../configurations/messages.const';
import { NavbarSectionView } from './navbar-section.view';

type HeroSectionProps = {
	startUrl: string;
	isAuthenticated: boolean;
	onJoin: (code: string) => void;
};

function JoinTicket({ onJoin }: Pick<HeroSectionProps, 'onJoin'>) {
	return (
		<section
			aria-labelledby="landing-join-title"
			className="bg-surface-default min-w-0 rounded-container border border-border-default [--ticket-padding:1rem] min-[375px]:[--ticket-padding:1.5rem] sm:[--ticket-padding:2rem] p-(--ticket-padding) text-text-default"
		>
			<div className="flex items-center gap-2 text-sm font-semibold text-brand-default">
				<Radio aria-hidden="true" className="size-5" />
				{M.liveLabel}
			</div>
			<h2 id="landing-join-title" className="mt-4 text-2xl font-bold tracking-tight">
				{M.joinTitle}
			</h2>
			<p className="mt-2 text-sm text-text-subtle">{M.joinHint}</p>
			<div className="join-ticket-divider mt-6 border-t border-dashed border-border-control pt-5">
				<JoinCodeForm
					ticket
					inputClassName="h-12 font-mono text-lg md:text-lg tracking-widest"
					className="[&_button]:h-12 [&_button]:px-3 sm:[&_button]:px-5"
					onJoin={onJoin}
				/>
			</div>
		</section>
	);
}

export function HeroSectionView({ startUrl, isAuthenticated, onJoin }: HeroSectionProps) {
	return (
		<section className="landing-ink">
			<div className="mx-auto max-w-6xl px-4 sm:px-8">
				<NavbarSectionView isAuthenticated={isAuthenticated} />
				<div className="grid items-center gap-6 py-9 sm:py-16 lg:grid-cols-12 lg:gap-x-12 lg:gap-y-6 lg:py-24">
					<h1 className="text-balance text-[clamp(2.25rem,5.5vw,4.5rem)] leading-[1.16] font-bold tracking-tight lg:col-span-7">
						{M.heroTitle} <span className="text-brand-default">{M.heroAccent}</span>
					</h1>
					<div className="min-w-0 lg:col-span-5 lg:row-span-2 lg:col-start-8 lg:row-start-1">
						<JoinTicket onJoin={onJoin} />
					</div>
					<div className="landing-actions space-y-6 lg:col-span-7">
						<p className="max-w-lg text-lg leading-relaxed text-text-subtle">
							{M.heroDescription}
						</p>
						<div className="flex flex-wrap items-center gap-x-5 gap-y-2">
							<Button asChild size="lg">
								<Link to={startUrl}>
									{M.createQuiz}
									<MoveRight aria-hidden="true" />
								</Link>
							</Button>
							<a
								href="#features"
								className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4"
							>
								{M.exploreFeatures}
							</a>
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
