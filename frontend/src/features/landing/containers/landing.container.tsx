import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { useSession } from '@/shared/auth/use-session';
import { CtaSectionView } from '../views/cta-section.view';
import { FeaturesSectionView } from '../views/features-section.view';
import { FooterSectionView } from '../views/footer-section.view';
import { HeroSectionView } from '../views/hero-section.view';

export function LandingContainer() {
	const navigate = useNavigate();
	const { isAuthenticated } = useSession();
	const startUrl = isAuthenticated
		? APP_ROUTES.quizCreate
		: APP_ROUTES.register + '?returnUrl=' + encodeURIComponent(APP_ROUTES.quizCreate);
	return (
		<div className="min-w-0 wrap-anywhere text-text-default">
			<HeroSectionView
				startUrl={startUrl}
				isAuthenticated={isAuthenticated}
				onJoin={(code) => navigate(APP_ROUTES.joinSession(code))}
			/>
			<FeaturesSectionView
				onBrowse={(search) => navigate({ pathname: APP_ROUTES.quizzesAll, search })}
			/>
			<CtaSectionView startUrl={startUrl} />
			<FooterSectionView />
		</div>
	);
}

export default LandingContainer;
