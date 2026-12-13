import { Button } from '@/shared/ui/button';
import { Link } from 'react-router-dom';
import { MoveRight } from '@/shared/icons';
import { LANDING_MESSAGES } from '../configurations/messages.const';

const CTASection = ({ startUrl }: { startUrl: string }) => {
	return (
		<section className="border-t border-border-default bg-surface-subtle py-12 sm:py-16">
			<div className="max-w-4xl mx-auto px-8 sm:px-6 lg:px-8 text-center text-text-default">
				<h2 className="text-text-default text-3xl md:text-4xl font-bold mb-6">
					{LANDING_MESSAGES.ctaTitle}
				</h2>
				<p className="text-lg mb-6 text-text-subtle">{LANDING_MESSAGES.ctaDescription}</p>
				<Button asChild size="lg">
					<Link to={startUrl}>
						{LANDING_MESSAGES.createQuiz}
						<MoveRight size={16} aria-hidden="true" />
					</Link>
				</Button>
			</div>
		</section>
	);
};

export default CTASection;
