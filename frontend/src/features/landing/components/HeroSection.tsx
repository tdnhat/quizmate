import { Link, useNavigate } from 'react-router-dom';
import { MoveRight } from 'lucide-react';
import { APP_ROUTES } from '@/config/app-routes';
import { Button } from '@/shared/ui/button';
import { JoinCodeForm } from '@/shared/ui/join-code-form';
import { LANDING_MESSAGES } from '../configurations/messages.const';
import LiveSessionPreview from './LiveSessionPreview';
import Navbar from './NavbarSection';

const HeroSection = ({ startUrl }: { startUrl: string }) => {
	const navigate = useNavigate();
	return (
		<section className="bg-brand-subtle py-10">
			<div className="mx-auto px-8">
				<Navbar />
				<div className="flex flex-col items-center justify-center">
					<div className="w-full max-w-4xl text-center mb-8">
						<h1 className="text-text-primary text-3xl sm:text-4xl md:text-6xl font-extrabold mb-6 md:mb-8">
							Create a quiz and host it live
						</h1>
						<p className="text-xl md:text-2xl mb-8 text-text-secondary max-w-3xl mx-auto">
							Write your questions, share a join code, and review the results in your
							library.
						</p>
						<div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
							<Button asChild size="lg">
								<Link to={startUrl}>
									Create a quiz <MoveRight size={16} aria-hidden="true" />
								</Link>
							</Button>
							<Button asChild variant="link">
								<a href="#features">Explore features</a>
							</Button>
						</div>

						<section
							aria-labelledby="landing-join-title"
							className="mx-auto mt-8 w-full max-w-md rounded-lg border border-border-default bg-surface p-4 text-left"
						>
							<h2
								id="landing-join-title"
								className="text-base font-semibold text-text-primary"
							>
								{LANDING_MESSAGES.joinTitle}
							</h2>
							<p className="mb-3 text-sm text-text-secondary">
								{LANDING_MESSAGES.joinHint}
							</p>
							<JoinCodeForm
								inputClassName="h-10 font-mono tracking-widest"
								onJoin={(code) => navigate(APP_ROUTES.joinSession(code))}
							/>
						</section>
					</div>
					<div className="w-full max-w-4xl mt-8">
						<LiveSessionPreview />
					</div>
				</div>
			</div>
		</section>
	);
};

export default HeroSection;
