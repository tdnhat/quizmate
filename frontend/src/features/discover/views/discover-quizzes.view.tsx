import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { subjectLabel } from '@/features/curriculum';
import { useDuplicateQuiz } from '@/features/library';
import { useSession } from '@/shared/auth/use-session';
import { APP_ROUTES as R } from '@/config/app-routes';
import { difficultyLabel, localize as t } from '@/lib/language';
import { Button } from '@/shared/ui/button';
import { CatalogCard, QuizCoverView, SaveQuiz, type QuizSummaryResponse } from '@/features/quizzes';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { DISCOVER_MESSAGES } from '../configurations/messages.const';

export interface DiscoverQuizzesViewProps {
	quizzes: QuizSummaryResponse[];
	isLoading: boolean;
	isError: boolean;
	onRetry: () => void;
}

function QuizFeedback({ quizzes, isLoading, isError, onRetry }: DiscoverQuizzesViewProps) {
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

	return null;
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

export function DiscoverQuizzesView(props: DiscoverQuizzesViewProps) {
	const [selected, setSelected] = useState<number | null>(null);
	const { quizzes, isError, isLoading } = props;
	const featured = quizzes.slice(0, 6);
	const subjects = new Map(featured.map((quiz) => [quiz.subjectId, quiz.subjectName] as const));
	const active = selected !== null && subjects.has(selected) ? selected : null;
	const visible =
		active === null ? featured : featured.filter((quiz) => quiz.subjectId === active);
	const filters = [[null, t('All', 'Tất cả')] as const, ...subjects];
	return (
		<section className="mt-2 min-w-0 space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<h2 className="type-h3 md:type-h2">
					{t('Explore featured quizzes', 'Bộ đề gợi ý')}
				</h2>
				{subjects.size > 1 && (
					<details className="relative">
						<summary className="cursor-pointer type-small font-semibold text-brand-default">
							{active === null
								? t('Filter by subject', 'Lọc theo môn')
								: subjects.get(active)}
						</summary>
						<div
							role="group"
							aria-label={t('Subject', 'Môn học')}
							className="absolute right-0 z-10 mt-2 grid w-56 gap-2 rounded-container border bg-surface-default p-3 shadow-overlay"
						>
							{filters.map(([id, name]) => (
								<button
									key={id ?? 'all'}
									type="button"
									aria-pressed={active === id}
									onClick={(e) => {
										setSelected(id);
										e.currentTarget.closest('details')?.removeAttribute('open');
									}}
									className="min-h-11 max-w-full rounded-control border border-border-control bg-surface px-4 text-sm font-semibold wrap-anywhere hover:border-brand aria-pressed:border-brand-strong aria-pressed:bg-brand-strong aria-pressed:text-surface md:min-h-9"
								>
									{name}
								</button>
							))}
						</div>
					</details>
				)}
			</div>
			{isError || isLoading || !visible.length ? (
				<QuizFeedback {...props} />
			) : (
				<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
					{visible.map((quiz) => (
						<CatalogCard featured key={quiz.id} quiz={quiz} />
					))}
				</div>
			)}
		</section>
	);
}
