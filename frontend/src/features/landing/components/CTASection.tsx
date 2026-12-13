import { Link } from 'react-router-dom';
import { MoveRight } from '@/shared/icons';
import { LANDING_MESSAGES } from '../configurations/messages.const';

const CTASection = ({ startUrl }: { startUrl: string }) => {
	return (
		<section className="py-20 bg-brand">
			<div className="max-w-4xl mx-auto px-8 sm:px-6 lg:px-8 text-center text-brand-foreground">
				<h2 className="text-brand-foreground text-3xl md:text-4xl font-bold mb-6">
					{LANDING_MESSAGES.ctaTitle}
				</h2>
				<p className="text-xl mb-8 opacity-90">{LANDING_MESSAGES.ctaDescription}</p>
				<Link
					to={startUrl}
					className="bg-surface text-brand-hover px-8 py-3 rounded-lg font-medium inline-flex items-center gap-2 hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-surface"
				>
					{LANDING_MESSAGES.createQuiz}
					<MoveRight size={16} aria-hidden="true" />
				</Link>
			</div>
		</section>
	);
};

export default CTASection;
