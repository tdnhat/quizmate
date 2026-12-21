import { Link, useNavigate } from 'react-router-dom';
import { subjectLabel } from '@/features/curriculum';
import { useDuplicateQuiz } from '@/features/library';
import { useSession } from '@/shared/auth/use-session';
import { APP_ROUTES as R } from '@/config/app-routes';
import { difficultyLabel, localize as t } from '@/lib/language';
import { Button } from '@/shared/ui/button';
import {
	BrowseQuizCardContainer,
	QuizCoverView,
	SaveQuiz,
	type QuizSummaryResponse,
} from '@/features/quizzes';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { DISCOVER_MESSAGES } from '../configurations/messages.const';

export interface DiscoverQuizzesViewProps {
	compact?: boolean;
	quizzes: QuizSummaryResponse[];
	isLoading: boolean;
	isError: boolean;
	onRetry: () => void;
}

export function DiscoverQuizzesView({
	compact,
	quizzes,
	isLoading,
	isError,
	onRetry,
}: DiscoverQuizzesViewProps) {
	if (isError) {
		return (
			<LoadError
				mode="inline"
				title={DISCOVER_MESSAGES.quizzesLoadErrorTitle}
				message={DISCOVER_MESSAGES.quizzesLoadErrorMessage}
				onRetry={onRetry}
			/>
		);
	}

	if (isLoading) {
		return (
			<div className="quiz-grid">
				{Array.from({ length: 6 }).map((_, idx) => (
					<Skeleton
						key={idx}
						className="aspect-video w-full rounded-2xl pb-32 box-content"
					/>
				))}
			</div>
		);
	}

	if (quizzes.length === 0) {
		return (
			<EmptyState
				variant="none-yet"
				title={DISCOVER_MESSAGES.quizzesEmptyTitle}
				description={DISCOVER_MESSAGES.quizzesEmptyDescription}
			/>
		);
	}

	if (compact)
		return (
			<div className="grid gap-3">
				{quizzes.map((quiz) => (
					<QuizRow key={quiz.id} quiz={quiz} />
				))}
			</div>
		);
	return (
		<div className="quiz-grid">
			{quizzes.map((quiz) => (
				<BrowseQuizCardContainer key={quiz.id} quiz={quiz} />
			))}
		</div>
	);
}

export function QuizRow({ quiz }: { quiz: QuizSummaryResponse }) {
	const duplicate = useDuplicateQuiz();
	const navigate = useNavigate();
	const { user } = useSession();
	return (
		<article className="flex min-w-0 flex-wrap items-center gap-3 rounded-container border bg-surface p-4">
			<div className="relative size-16 overflow-hidden rounded-control bg-surface-muted">
				<QuizCoverView quiz={quiz} />
			</div>
			<div className="min-w-0 flex-1 basis-44">
				<h3 className="font-semibold wrap-anywhere">
					<Link className="hover:text-brand" to={R.quizDetail(quiz.id)}>
						{quiz.title}
					</Link>
				</h3>
				<p className="mt-1 text-sm text-text-subtle">
					{[
						subjectLabel(quiz.subjectName, quiz.gradeName),
						difficultyLabel(quiz.difficulty),
						quiz.timeMinutes &&
							t(`${quiz.timeMinutes} min`, `${quiz.timeMinutes} phút`),
						t(`${quiz.completions} attempts`, `${quiz.completions} lượt làm`),
						quiz.rating > 0 && quiz.rating.toFixed(1) + ' ★',
					]
						.filter(Boolean)
						.join(' · ')}
				</p>
			</div>
			<div className="flex flex-wrap items-center gap-2">
				{user && <SaveQuiz userId={user.id} quiz={quiz} />}
				<Button asChild size="sm" variant="outline">
					<Link to={R.quizTake(quiz.id)}>{t('Practice', 'Luyện tập')}</Link>
				</Button>
				{user && (
					<Button
						size="sm"
						variant="outline"
						disabled={duplicate.isPending}
						onClick={() =>
							duplicate.mutate(quiz.id, {
								onSuccess: (id) => navigate(R.quizEdit(id)),
							})
						}
					>
						{t('Copy to Studio', 'Nhân bản vào Studio')} ↗
					</Button>
				)}
			</div>
		</article>
	);
}
