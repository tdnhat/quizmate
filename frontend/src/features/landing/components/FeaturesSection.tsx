import { LANDING_MESSAGES } from '../configurations/messages.const';

const FeaturesSection = () => {
	return (
		<section id="features" className="bg-surface py-12 md:py-20">
			<div className="container mx-auto max-w-4xl px-8">
				<div className="flex flex-col items-center gap-8 md:gap-12 text-center">
					<div className="mb-8 md:mb-12">
						<h2 className="text-text-primary text-3xl md:text-4xl font-semibold my-4">
							{LANDING_MESSAGES.featuresTitle}
						</h2>
						<p className="text-text-secondary text-lg md:text-xl">
							{LANDING_MESSAGES.featuresDescription}
						</p>
					</div>

					{/* Feature 1 */}
					<div className="flex flex-col md:flex-row items-center justify-between md:gap-12 lg:gap-24">
						<div className="flex flex-col items-start gap-4 order-2 md:order-1 text-center md:text-left">
							<h2 className="text-text-primary text-3xl md:text-4xl font-medium w-full">
								{LANDING_MESSAGES.liveTitle}
							</h2>
							<p className="text-text-secondary text-lg md:text-xl">
								{LANDING_MESSAGES.liveDescription}
							</p>
						</div>
						<div className="w-full md:w-auto mb-6 md:mb-0 order-1 md:order-2">
							<img
								src="/landing_feature_1.svg"
								alt=""
								className="h-64 md:h-64 mx-auto"
							/>
						</div>
					</div>

					{/* Feature 2 */}
					<div className="flex flex-col md:flex-row items-center justify-between md:gap-12 lg:gap-24">
						<div className="w-full md:w-auto mb-6 md:mb-0">
							<img
								src="/landing_feature_2.svg"
								alt=""
								className="h-64 md:h-64 mx-auto"
							/>
						</div>
						<div className="flex flex-col items-start gap-4 text-center md:text-left">
							<h2 className="text-text-primary text-3xl md:text-4xl font-medium w-full">
								{LANDING_MESSAGES.browseTitle}
							</h2>
							<p className="text-text-secondary text-lg md:text-xl">
								{LANDING_MESSAGES.browseDescription}
							</p>
						</div>
					</div>

					{/* Feature 3 */}
					<div className="flex flex-col md:flex-row items-center justify-between md:gap-12 lg:gap-24">
						<div className="flex flex-col items-start gap-4 order-2 md:order-1 text-center md:text-left">
							<h2 className="text-text-primary text-3xl md:text-4xl font-medium w-full">
								{LANDING_MESSAGES.aiTitle}
							</h2>
							<p className="text-text-secondary text-lg md:text-xl">
								{LANDING_MESSAGES.aiDescription}
							</p>
						</div>
						<div className="w-full md:w-auto mb-6 md:mb-0 order-1 md:order-2">
							<img
								src="/landing_feature_3.svg"
								alt=""
								className="h-64 md:h-64 mx-auto"
							/>
						</div>
					</div>
				</div>
			</div>
		</section>
	);
};

export default FeaturesSection;
