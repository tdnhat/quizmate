import { questionLabel } from '@/shared/question-labels';
import { QuizCoverView } from '../views/quiz-cover.view';
import { CatalogPage } from '@/shared/ui/catalog-page';
import { localize as t } from '@/lib/language';
import { subjectLabel } from '@/features/curriculum';
import { difficultyLabel } from '@/lib/language';
import { getDetailFailure } from '@/shared/api/api-error';

import { QuestionContent, QuestionMedia } from '@/shared/ui/question-content';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { QuizLeaderboardContainer } from '@/features/leaderboards';
import { useSavedQuizStatus, useToggleSavedStatus } from '@/features/library';
import { QuizReviewsContainer } from '@/features/reviews';
import { cn } from '@/lib/cn';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { useSession } from '@/shared/auth/use-session';
import { Bookmark, Pencil, Play, Radio } from '@/shared/icons';
import { notify } from '@/shared/notify';
import { Button } from '@/shared/ui/button';
import { DetailError } from '@/shared/ui/load-error';
import { PageLoader } from '@/shared/ui/page-loader';

import { QUIZ_DETAIL_MESSAGES } from '../configurations/messages.const';
import { useQuizById } from '../hooks/quizzes.queries';
import { difficultyPillClass } from '../views/quiz-grid.view';

export function QuizDetailContainer() {
	const { quizId: rawQuizId } = useParams<{ quizId: string }>();
	const quizId = parseEntityId(rawQuizId);
	const navigate = useNavigate();
	const { hash } = useLocation();
	const { user, isAuthenticated } = useSession();

	const quizQuery = useQuizById(quizId);
	const quiz = quizQuery.data;

	const savedStatusQuery = useSavedQuizStatus(quiz?.id, isAuthenticated && !quizQuery.isError);
	const toggleSavedMutation = useToggleSavedStatus();
	const toggleSaved = (id: number) =>
		toggleSavedMutation.mutate(id, {
			onSuccess: (result) =>
				notify.success(
					result.isSaved
						? QUIZ_DETAIL_MESSAGES.savedSuccess
						: QUIZ_DETAIL_MESSAGES.unsavedSuccess,
				),
		});

	if (quizId && quizQuery.isLoading) return <PageLoader />;
	if (!quizId || quizQuery.isError || !quiz) {
		return (
			<div className="page-reading space-y-4 p-6">
				<DetailError
					failure={getDetailFailure(quizQuery.error)}
					missing={{
						title: QUIZ_DETAIL_MESSAGES.notFoundTitle,
						description: quizId
							? QUIZ_DETAIL_MESSAGES.notFoundMessage
							: QUIZ_DETAIL_MESSAGES.legacy,
						action: { label: QUIZ_DETAIL_MESSAGES.browse, to: APP_ROUTES.quizzesAll },
					}}
					onRetry={() => void quizQuery.refetch()}
				/>
			</div>
		);
	}
	const isOwner = user?.id === quiz.owner.id;
	const canHost = hasRole(user, 'Teacher') || isAdmin(user);
	const hostFirst = canHost && (isOwner || hasRole(user, 'Teacher'));
	const isSaved = savedStatusQuery.data?.isSaved ?? false;
	// Only a published quiz can be taken or hosted; owners also open their drafts here.
	const isPlayable = quiz.status === 'Published';
	const statusLabel = QUIZ_DETAIL_MESSAGES.statusBadge[quiz.status];
	const examSettings = quiz.examSettings;
	const answerReleaseLabel =
		examSettings?.answerRelease === 'immediate'
			? t('Show answers immediately', 'Hiện đáp án ngay')
			: examSettings?.answerRelease === 'afterClose'
				? t('Show answers after close', 'Hiện đáp án sau khi đóng')
				: examSettings?.answerRelease === 'never'
					? t('Do not show answers', 'Không hiện đáp án')
					: null;

	const counts = new Map<string, number>();
	for (const q of quiz.questions) {
		if (q.questionType) counts.set(q.questionType, (counts.get(q.questionType) ?? 0) + 1);
	}
	const title = t('Quiz details', 'Chi tiết bộ đề');
	if (hash === '#reviews')
		return (
			<CatalogPage
				title={t('Reviews and feedback', 'Đánh giá & phản hồi')}
				back={APP_ROUTES.quizDetail(quiz.id)}
				backLabel={title}
			>
				<QuizReviewsContainer key={quiz.id} quizId={quiz.id} canReview={!isOwner} />
			</CatalogPage>
		);
	return (
		<CatalogPage
			title={title}
			back={APP_ROUTES.quizzesAll}
			backLabel={t('All quizzes', 'Tất cả bộ đề')}
		>
			<div
				className={
					isAuthenticated
						? 'grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(19rem,1fr)]'
						: 'mx-auto max-w-3xl'
				}
			>
				<div className="min-w-0 space-y-4">
					<section className="overflow-hidden rounded-(--radius-hero) border bg-surface-default">
						<div className="relative flex min-h-36 flex-col justify-between gap-6 p-4 md:min-h-48 md:p-6 lg:min-h-56">
							<QuizCoverView illustrated quiz={quiz} />
							<div className="absolute inset-0 bg-linear-to-t from-brand-on-subtle/95 via-brand-on-subtle/30 to-transparent" />
							<div className="relative flex flex-wrap gap-2 type-caption">
								<span className="rounded-full bg-surface-default px-3 py-1 text-brand-strong">
									{subjectLabel(quiz.subjectName, quiz.gradeName)}
								</span>
								{quiz.difficulty && (
									<span
										className={cn(
											'rounded-full px-3 py-1',
											difficultyPillClass(quiz.difficulty),
										)}
									>
										{difficultyLabel(quiz.difficulty)}
									</span>
								)}
								{quiz.rating > 0 && (
									<span className="rounded-full bg-surface-default px-3 py-1 text-brand-strong">
										{'★ ' + quiz.rating.toFixed(1)}
									</span>
								)}
								{!isPlayable && statusLabel && (
									<span className="rounded-full bg-surface-default px-3 py-1 text-brand-strong">
										{statusLabel}
									</span>
								)}
							</div>
							<h2 className="relative type-h1 text-text-on-brand">{quiz.title}</h2>
						</div>
						<div className="space-y-4 p-4 md:p-6">
							{quiz.description && (
								<p className="text-text-subtle">{quiz.description}</p>
							)}
							<div className="grid grid-cols-2 gap-2 md:grid-cols-4">
								{[
									QUIZ_DETAIL_MESSAGES.questionsCount(quiz.questionCount),
									quiz.timeMinutes
										? QUIZ_DETAIL_MESSAGES.timeLimit(quiz.timeMinutes)
										: QUIZ_DETAIL_MESSAGES.noTimeLimit,
									QUIZ_DETAIL_MESSAGES.completions(quiz.completions),
									QUIZ_DETAIL_MESSAGES.passingScore(quiz.passingScore),
								].map((v, i) => (
									<span
										key={i}
										className="rounded-control bg-surface-subtle p-3 type-small font-semibold tabular-nums"
									>
										{v}
									</span>
								))}
							</div>
							<div
								className={cn(
									'grid-cols-2 gap-4 border-t pt-4 lg:grid',
									examSettings ? 'grid grid-cols-1' : 'hidden',
								)}
							>
								{counts.size > 0 && (
									<div className="hidden lg:block">
										<h3 className="mb-2 type-caption">
											{t('Question types', 'Phân bổ dạng câu hỏi')}
										</h3>
										<div className="flex flex-wrap gap-2">
											{[...counts].map(([type, count]) => (
												<span
													key={type}
													className="rounded-full bg-surface-subtle px-3 py-1 type-caption"
												>
													{questionLabel(type)} ({count})
												</span>
											))}
										</div>
									</div>
								)}
								<div>
									<h3 className="mb-2 type-caption">
										{t('Practice rules', 'Quy chế làm bài')}
									</h3>
									<p className="type-small">
										{QUIZ_DETAIL_MESSAGES.passingScore(quiz.passingScore)}
									</p>
									<p className="type-small">
										{quiz.timeMinutes
											? QUIZ_DETAIL_MESSAGES.timeLimit(quiz.timeMinutes)
											: QUIZ_DETAIL_MESSAGES.noTimeLimit}
									</p>
									{examSettings && (
										<ul className="mt-2 flex flex-wrap gap-2 type-caption">
											{answerReleaseLabel && (
												<li className="rounded-full bg-surface-subtle px-2.5 py-1 text-text-secondary">
													{answerReleaseLabel}
												</li>
											)}
											<li className="rounded-full bg-surface-subtle px-2.5 py-1 text-text-secondary">
												{examSettings.maxAttempts != null
													? t(
															`Max ${examSettings.maxAttempts} ${examSettings.maxAttempts === 1 ? 'attempt' : 'attempts'}`,
															`Tối đa ${examSettings.maxAttempts} lượt làm`,
														)
													: t(
															'Unlimited attempts',
															'Không giới hạn lượt làm',
														)}
											</li>
											{examSettings.shuffleQuestions && (
												<li className="rounded-full bg-surface-subtle px-2.5 py-1 text-text-secondary">
													{t('Shuffle questions', 'Trộn câu hỏi')}
												</li>
											)}
											{examSettings.shuffleAnswers && (
												<li className="rounded-full bg-surface-subtle px-2.5 py-1 text-text-secondary">
													{t('Shuffle answers', 'Trộn đáp án')}
												</li>
											)}
										</ul>
									)}
								</div>
							</div>
							{quiz.primaryTopicName && (
								<p className="type-small">{quiz.primaryTopicName}</p>
							)}
							<div className="grid grid-cols-2 gap-2 border-t pt-4 md:flex md:flex-wrap">
								{isPlayable ? (
									<>
										<Button
											type="button"
											className={canHost ? '' : 'col-span-full'}
											variant={hostFirst ? 'outline' : 'default'}
											onClick={() => navigate(APP_ROUTES.quizTake(quiz.id))}
										>
											<Play className="mr-1.5 h-4 w-4" aria-hidden="true" />
											{QUIZ_DETAIL_MESSAGES.startQuizButton}
										</Button>

										{canHost && (
											<Button
												type="button"
												variant={hostFirst ? 'default' : 'outline'}
												onClick={() =>
													navigate(APP_ROUTES.quizHost(quiz.id))
												}
											>
												<Radio
													className="mr-1.5 h-4 w-4"
													aria-hidden="true"
												/>
												{QUIZ_DETAIL_MESSAGES.hostSessionButton}
											</Button>
										)}
									</>
								) : (
									<p className="w-full text-sm text-text-secondary">
										{QUIZ_DETAIL_MESSAGES.notPlayableHint}
									</p>
								)}

								{isAuthenticated && (
									<Button
										type="button"
										variant="outline"
										disabled={toggleSavedMutation.isPending}
										onClick={() => toggleSaved(quiz.id)}
									>
										<Bookmark
											className={cn(
												'mr-1.5 h-4 w-4',
												isSaved && 'fill-current',
											)}
											aria-hidden="true"
										/>
										{isSaved
											? QUIZ_DETAIL_MESSAGES.savedButton
											: QUIZ_DETAIL_MESSAGES.saveButton}
									</Button>
								)}

								{isOwner && (
									<Button
										type="button"
										variant={isPlayable ? 'secondary' : 'default'}
										onClick={() => navigate(APP_ROUTES.quizEdit(quiz.id))}
									>
										<Pencil className="mr-1.5 h-4 w-4" aria-hidden="true" />
										{QUIZ_DETAIL_MESSAGES.editQuizButton}
									</Button>
								)}
								<Button asChild variant="outline" className="col-span-full">
									<Link to="#reviews">{t('View reviews', 'Xem đánh giá')}</Link>
								</Button>
							</div>
						</div>
					</section>
					<div className="flex items-center gap-3 rounded-container border bg-surface-default p-5">
						<span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-subtle font-semibold text-brand-strong">
							{(quiz.owner.displayName || quiz.owner.userName || '').slice(0, 1)}
						</span>
						{QUIZ_DETAIL_MESSAGES.createdBy(
							quiz.owner.displayName || quiz.owner.userName || '',
						)}
					</div>
				</div>
				<QuizLeaderboardContainer quizId={quiz.id} />
			</div>
			<details className="rounded-container border bg-surface-default p-5">
				<summary className="cursor-pointer type-h3">
					{QUIZ_DETAIL_MESSAGES.questionsPreviewTitle}
				</summary>
				<ol className="divide-y divide-border-default">
					{quiz.questions.map((q, index) => (
						<li
							key={q.id}
							className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 py-2.5 text-sm"
						>
							<div className="min-w-0 space-y-2">
								<QuestionContent question={q} number={index + 1} />
								<QuestionMedia question={q} />
							</div>
							<span className="whitespace-nowrap text-text-secondary tabular-nums">
								{QUIZ_DETAIL_MESSAGES.pointsLabel(q.points)}
							</span>
						</li>
					))}
				</ol>
			</details>
		</CatalogPage>
	);
}
export default QuizDetailContainer;
