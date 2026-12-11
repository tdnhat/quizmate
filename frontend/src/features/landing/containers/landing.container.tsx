import { motion } from 'framer-motion';
import CTASection from '../components/CTASection';
import FeaturesSection from '../components/FeaturesSection';
import Footer from '../components/FooterSection';
import HeroSection from '../components/HeroSection';
import PricingSection from '../components/PricingSection';
import TestimonialsSection from '../components/TestimonialsSection';

const containerVariants = {
	hidden: { opacity: 0 },
	visible: {
		opacity: 1,
		transition: {
			staggerChildren: 0.2,
			delayChildren: 0.1,
		},
	},
};

const sectionVariants = {
	hidden: { opacity: 0, y: 20 },
	visible: {
		opacity: 1,
		y: 0,
		transition: {
			duration: 0.6,
			ease: 'easeOut' as const,
		},
	},
};

export function LandingContainer() {
	return (
		<motion.div
			className="landing-page scroll-smooth"
			initial="hidden"
			animate="visible"
			variants={containerVariants}
		>
			<motion.div variants={sectionVariants}>
				<HeroSection />
			</motion.div>
			<motion.div variants={sectionVariants}>
				<FeaturesSection />
			</motion.div>
			<motion.div variants={sectionVariants}>
				<TestimonialsSection />
			</motion.div>
			<motion.div variants={sectionVariants}>
				<PricingSection />
			</motion.div>
			<motion.div variants={sectionVariants}>
				<CTASection />
			</motion.div>
			<motion.div variants={sectionVariants}>
				<Footer />
			</motion.div>
		</motion.div>
	);
}

export default LandingContainer;
