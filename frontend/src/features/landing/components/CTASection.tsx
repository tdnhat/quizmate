import { Link } from 'react-router-dom';
import { MoveRight } from 'lucide-react';

const CTASection = ({ startUrl }: { startUrl: string }) => {
	return (
		<section className="py-20 bg-brand">
			<div className="max-w-4xl mx-auto px-8 sm:px-6 lg:px-8 text-center text-brand-foreground">
				<h2 className="text-brand-foreground text-3xl md:text-4xl font-bold mb-6">
					Ready to Create Your First Quiz?
				</h2>
				<p className="text-xl mb-8 opacity-90">
					Add questions, save a draft, and publish when you are ready.
				</p>
				<Link
					to={startUrl}
					className="bg-surface text-brand-hover px-8 py-3 rounded-lg font-medium inline-flex items-center gap-2 hover:shadow-lg transition-shadow"
				>
					Get Started Now
					<MoveRight size={20} />
				</Link>
			</div>
		</section>
	);
};

export default CTASection;
