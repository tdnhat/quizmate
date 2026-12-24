import { Button } from '@/shared/ui/button';
import { Link } from 'react-router-dom';
import { MoveRight } from '@/shared/icons';
import { LANDING_MESSAGES } from '../configurations/messages.const';

export const CtaSectionView = ({ startUrl }: { startUrl: string }) => {
	return (
		<section className="mx-auto max-w-7xl px-4 pb-14 sm:px-8">
			<div className="oli-whisper rounded-(--radius-hero) border border-border-control px-6 py-12 text-center text-text-default sm:px-12 sm:py-14">
				<h2 className="mb-3 type-h2 text-text-default">{LANDING_MESSAGES.ctaTitle}</h2>
				<p className="mx-auto mb-8 max-w-xl type-body text-text-subtle">
					{LANDING_MESSAGES.ctaDescription}
				</p>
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
