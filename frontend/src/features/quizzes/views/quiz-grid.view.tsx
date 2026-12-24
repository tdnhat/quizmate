import { QuizCoverView } from './quiz-cover.view';
import { subjectLabel } from '@/features/curriculum';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { QUIZZES_BROWSE_MESSAGES } from '../configurations/messages.const';
import type { QuizSummaryResponse } from '../models/response/quiz.response';
import { Link } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { localize as t, difficultyLabel } from '@/lib/language';
import { cn } from '@/lib/cn';
import { useSession } from '@/shared/auth/use-session';
import { Button } from '@/shared/ui/button';
import { SaveQuiz } from '../containers/browse-quiz-card.container';

export function difficultyPillClass(difficulty: string): string {
	switch (difficulty) {
		case 'Beginner':
			return 'bg-success-subtle text-success-foreground';
		case 'Intermediate':
			return 'bg-warning-subtle text-warning-foreground';
		case 'Advanced':
			return 'bg-danger-subtle text-danger-foreground';
		default:
			return 'bg-brand-subtle text-brand-on-subtle';
	}
}

export interface QuizGridViewProps {
	quizzes: QuizSummaryResponse[];
	heading?: 'h2' | 'h3';
	recent?: boolean;
	isLoading?: boolean;
	isError?: boolean;
	isNarrowing?: boolean;
	skeletonCount?: number;
	onRetry?: () => void;
	onClearFilters?: () => void;
}

export function QuizGridView({
	quizzes,
	heading,
	recent,
	isLoading = false,
	isError = false,
	isNarrowing = false,
	skeletonCount = 6,
	onRetry,
	onClearFilters,
}: QuizGridViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={QUIZZES_BROWSE_MESSAGES.loadErrorTitle}
				message={QUIZZES_BROWSE_MESSAGES.loadErrorMessage}
				onRetry={onRetry}
			/>
		);
	}

	if (isLoading) {
		return (
			<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
				{Array.from({ length: skeletonCount }).map((_, idx) => (
					<Skeleton key={idx} className="h-56 w-full rounded-container" />
				))}
			</div>
		);
	}

	if (quizzes.length === 0) {
		return isNarrowing ? (
			<EmptyState
				heading={heading}
				variant="no-results"
				title={QUIZZES_BROWSE_MESSAGES.emptyNoResultsTitle}
				description={QUIZZES_BROWSE_MESSAGES.emptyNoResultsDescription}
				onClearFilters={onClearFilters}
			/>
		) : (
			<EmptyState
				heading={heading}
				variant="none-yet"
				title={QUIZZES_BROWSE_MESSAGES.emptyNoneTitle}
				description={QUIZZES_BROWSE_MESSAGES.emptyNoneDescription}
			/>
		);
	}

	return (
		<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
			{quizzes.map((quiz) => (
				<CatalogCard
					key={quiz.id}
					quiz={quiz}
					featured={heading !== 'h2'}
					recent={recent}
				/>
			))}
		</div>
	);
}

export function CatalogCard({
	quiz,
	featured = false,
	compact = false,
	recent = false,
}: {
	quiz: QuizSummaryResponse;
	featured?: boolean;
	compact?: boolean;
	recent?: boolean;
}) {
	const Heading = featured ? 'h3' : 'h2';
	const { user } = useSession();
	const detail = R.quizDetail(quiz.id);
	const labels = QUIZZES_BROWSE_MESSAGES;
	return (
		<article className="relative flex min-w-0 items-center gap-3 overflow-hidden rounded-container border border-border-subtle bg-surface-default p-3 hover:border-brand-default md:flex-col md:items-stretch md:gap-0 md:p-0">
			<div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-control md:aspect-[2.3] md:h-auto md:w-full md:rounded-none">
				<QuizCoverView illustrated quiz={quiz} />
				<div className="absolute inset-x-3 top-3 hidden items-start justify-between gap-2 md:flex">
					<span className="line-clamp-2 rounded-full bg-surface-default px-3 py-1 type-caption text-brand-strong">
						{subjectLabel(quiz.subjectName, quiz.gradeName)}
					</span>
					<span
						className={cn(
							'shrink-0 rounded-full px-2 py-1 type-caption',
							difficultyPillClass(quiz.difficulty),
						)}
					>
						{difficultyLabel(quiz.difficulty)}
					</span>
				</div>
			</div>
			<div className="flex min-w-0 flex-1 flex-col gap-1 md:gap-2 md:p-5">
				<p className="flex flex-wrap items-center gap-1.5 type-caption text-brand-strong md:hidden">
					<span>{subjectLabel(quiz.subjectName, quiz.gradeName)}</span>
					<span
						className={cn(
							'rounded-full px-2 py-0.5',
							difficultyPillClass(quiz.difficulty),
						)}
					>
						{difficultyLabel(quiz.difficulty)}
					</span>
				</p>
				<Heading className="font-semibold wrap-anywhere md:type-h3">
					<Link
						className="after:absolute after:inset-0 hover:text-brand-strong"
						to={detail}
					>
						{quiz.title}
					</Link>
				</Heading>
				{!compact && quiz.description && (
					<p className="hidden type-small text-text-subtle lg:line-clamp-2">
						{quiz.description}
					</p>
				)}
				<div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 type-small text-text-subtle md:border-t md:pt-3">
					<span>{labels.questionsLabel(quiz.questionCount)}</span>
					{!!quiz.timeMinutes && <span>{labels.minutesLabel(quiz.timeMinutes)}</span>}
					{quiz.rating > 0 && (
						<span className="md:ml-auto">★ {quiz.rating.toFixed(1)}</span>
					)}
					{quiz.completions > 0 && (
						<span className="hidden lg:inline">
							{quiz.completions} {t('plays', 'lượt')}
						</span>
					)}
				</div>
				{!featured && !quiz.examSettings && (
					<Button variant="link" size="sm" className="relative self-start px-0" asChild>
						<Link to={R.quizTake(quiz.id)}>{t('Practice', 'Làm bài')}</Link>
					</Button>
				)}
			</div>
			{user && !recent && (
				<div className="relative md:absolute md:right-3 md:top-14">
					<SaveQuiz userId={user.id} quiz={quiz} />
				</div>
			)}
		</article>
	);
}
