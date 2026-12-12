const FeaturesSection = () => {
	return (
		<section id="features" className="bg-surface py-12 md:py-20">
			<div className="container mx-auto max-w-4xl px-8">
				<div className="flex flex-col items-center gap-8 md:gap-12 text-center">
					<div className="mb-8 md:mb-12">
						<h2 className="text-text-primary text-3xl md:text-4xl font-semibold my-4">
							Create and Host Quizzes
						</h2>
						<p className="text-text-secondary text-lg md:text-xl">
							Easily craft your quizzes in one intuitive platform.
						</p>
					</div>

					{/* Feature 1 */}
					<div className="flex flex-col md:flex-row items-center justify-between md:gap-12 lg:gap-24">
						<div className="flex flex-col items-start gap-4 order-2 md:order-1 text-center md:text-left">
							<h2 className="text-text-primary text-3xl md:text-4xl font-medium w-full">
								Stay on Top of the Game
							</h2>
							<p className="text-text-secondary text-lg md:text-xl">
								Fuel engagement with our dynamic leaderboard—track top scorers,
								ignite friendly competition, and watch your audience compete in real
								time.
							</p>
						</div>
						<div className="w-full md:w-auto mb-6 md:mb-0 order-1 md:order-2">
							<img
								src="/landing_feature_1.svg"
								alt="Feature 1"
								className="h-64 md:h-64 mx-auto"
							/>
						</div>
					</div>

					{/* Feature 2 */}
					<div className="flex flex-col md:flex-row items-center justify-between md:gap-12 lg:gap-24">
						<div className="w-full md:w-auto mb-6 md:mb-0">
							<img
								src="/landing_feature_2.svg"
								alt="Feature 2"
								className="h-64 md:h-64 mx-auto"
							/>
						</div>
						<div className="flex flex-col items-start gap-4 text-center md:text-left">
							<h2 className="text-text-primary text-3xl md:text-4xl font-medium w-full">
								Browse by Subject
							</h2>
							<p className="text-text-secondary text-lg md:text-xl">
								Browse public quizzes by subject and filter by difficulty to find
								your next challenge.
							</p>
						</div>
					</div>

					{/* Feature 3 */}
					<div className="flex flex-col md:flex-row items-center justify-between md:gap-12 lg:gap-24">
						<div className="flex flex-col items-start gap-4 order-2 md:order-1 text-center md:text-left">
							<h2 className="text-text-primary text-3xl md:text-4xl font-medium w-full">
								AI-Powered Question Generation
							</h2>
							<p className="text-text-secondary text-lg md:text-xl">
								Never run out of ideas! Leverage our AI-driven engine to instantly
								generate smart, engaging questions that adapt to your quiz style.
							</p>
						</div>
						<div className="w-full md:w-auto mb-6 md:mb-0 order-1 md:order-2">
							<img
								src="/landing_feature_3.svg"
								alt="Feature 3"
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
