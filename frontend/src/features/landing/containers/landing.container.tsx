import { APP_ROUTES } from '@/config/app-routes';
import { useSession } from '@/shared/auth/use-session';
import CTASection from '../components/CTASection';
import FeaturesSection from '../components/FeaturesSection';
import Footer from '../components/FooterSection';
import HeroSection from '../components/HeroSection';

export function LandingContainer() {
	const { isAuthenticated } = useSession();
	const startUrl = isAuthenticated
		? APP_ROUTES.quizCreate
		: APP_ROUTES.register + '?returnUrl=' + encodeURIComponent(APP_ROUTES.quizCreate);
	return (
		<div className="min-w-0 wrap-anywhere text-text-default">
			<HeroSection startUrl={startUrl} />
			<FeaturesSection />
			<CTASection startUrl={startUrl} />
			<Footer />
		</div>
	);
}

export default LandingContainer;
