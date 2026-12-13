import { Link, useNavigate } from 'react-router-dom';
import { MoveRight } from 'lucide-react';
import { APP_ROUTES } from '@/config/app-routes';
import { JoinCodeForm } from '@/shared/ui/join-code-form';
import { LANDING_MESSAGES } from '../configurations/messages.const';
import LiveSessionPreview from './LiveSessionPreview';
import Navbar from './NavbarSection';

const HeroSection = ({ startUrl }: { startUrl: string }) => {
	const navigate = useNavigate();
	const scrollToSection = (sectionId: string) => {
		const element = document.getElementById(sectionId);
		if (element) {
			element.scrollIntoView({ behavior: 'smooth' });
		}
	};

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
						<div className="flex flex-col sm:flex-row items-center justify-center gap-4">
							<Link
								to="/#features"
								className="w-full sm:w-[230px]"
								onClick={() => scrollToSection('features')}
							>
								<div className="w-full bg-surface font-medium py-3 px-6 rounded-lg shadow hover:cursor-pointer hover:text-brand-hover hover:shadow-md transition">
									Learn More
								</div>
							</Link>
							<Link to={startUrl} className="w-full sm:w-[230px]">
								<div className="w-full bg-brand font-medium text-brand-foreground py-3 px-6 rounded-lg shadow hover:cursor-pointer hover:bg-brand-hover hover:shadow-md transition">
									<div className="flex items-center justify-center gap-2">
										<span>Get Started</span>
										<MoveRight size={16} />
									</div>
								</div>
							</Link>
						</div>

						<section
							aria-labelledby="landing-join-title"
							className="mx-auto mt-8 w-full max-w-md rounded-lg border border-border-default bg-surface p-4 text-left shadow-sm"
						>
							<h2 id="landing-join-title" className="text-base font-semibold text-text-primary">
								{LANDING_MESSAGES.joinTitle}
							</h2>
							<p className="mb-3 text-sm text-text-secondary">{LANDING_MESSAGES.joinHint}</p>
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
