import { APP_ROUTES } from '@/config/app-routes';
import { useSession } from '@/shared/auth/use-session';
import { motion } from 'framer-motion';
import CTASection from '../components/CTASection';
import FeaturesSection from '../components/FeaturesSection';
import Footer from '../components/FooterSection';
import HeroSection from '../components/HeroSection';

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
	const { isAuthenticated } = useSession();
	const startUrl = isAuthenticated
		? APP_ROUTES.quizCreate
		: APP_ROUTES.register + '?returnUrl=' + encodeURIComponent(APP_ROUTES.quizCreate);
	return (
		<motion.div
			className="landing-page scroll-smooth text-text-primary"
			initial="hidden"
			animate="visible"
			variants={containerVariants}
		>
			<motion.div variants={sectionVariants}>
				<HeroSection startUrl={startUrl} />
			</motion.div>
			<motion.div variants={sectionVariants}>
				<FeaturesSection />
			</motion.div>
			<motion.div variants={sectionVariants}>
				<CTASection startUrl={startUrl} />
			</motion.div>
			<motion.div variants={sectionVariants}>
				<Footer />
			</motion.div>
		</motion.div>
	);
}

export default LandingContainer;
