import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MoveRight } from 'lucide-react';

const CTASection = ({ startUrl }: { startUrl: string }) => {
	const containerVariants = {
		hidden: {
			opacity: 0,
			y: 30,
		},
		visible: {
			opacity: 1,
			y: 0,
			transition: {
				duration: 0.8,
				ease: 'easeOut',
			},
		},
	};

	return (
		<section className="py-20 bg-gradient-to-br from-cyan-700 to-cyan-800">
			<motion.div
				className="max-w-4xl mx-auto px-8 sm:px-6 lg:px-8 text-center text-white"
				initial="hidden"
				whileInView="visible"
				viewport={{ once: true, margin: '-100px' }}
				variants={containerVariants}
			>
				<h2 className="text-white text-3xl md:text-4xl font-bold mb-6">
					Ready to Create Your First Quiz?
				</h2>
				<p className="text-xl mb-8 opacity-90">
					Add questions, save a draft, and publish when you are ready.
				</p>
				<Link
					to={startUrl}
					className="bg-white text-cyan-800 px-8 py-3 rounded-lg font-medium inline-flex items-center gap-2 hover:shadow-lg transition-shadow"
				>
					Get Started Now
					<MoveRight size={20} />
				</Link>
			</motion.div>
		</section>
	);
};

export default CTASection;
