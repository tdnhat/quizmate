import { StudioOverview } from '@/features/library/containers/studio-projects';
import { subjectLabel } from '@/features/curriculum';
import { Link, useNavigate } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { nextAssignment, useUpcomingAssignments } from '@/features/assignments';
import { useMyResults } from '@/features/library';
import { formatDateTime, formatDuration, formatPoints } from '@/lib/format';
import { useSession } from '@/shared/auth/use-session';
import { hasRole, isAdmin } from '@/shared/auth/permissions';
import { Button } from '@/shared/ui/button';
import { JoinCodeForm } from '@/shared/ui/join-code-form';
import { LoadError } from '@/shared/ui/load-error';
import { PageHeader } from '@/shared/ui/page-header';
import { Skeleton } from '@/shared/ui/skeleton';
import { DISCOVER_MESSAGES as M } from '../configurations/messages.const';
import { LearningSetupContainer } from '@/features/account';
import { ResumePracticeContainer } from '@/features/quizzes';
import { localize } from '@/lib/language';
import {
	useDiscoverSubjects,
	useLearningSuggestions,
	useOpenRooms,
} from '../hooks/discover.queries';
import { DiscoverQuizzesView } from '../views/discover-quizzes.view';
import { DiscoverSectionHeaderView } from '../views/discover-section-header.view';

export function DiscoverContainer() {
	const navigate = useNavigate();
	const { user } = useSession();
	const teacher = hasRole(user, 'Teacher') || isAdmin(user);
	const parent = hasRole(user, 'Parent');
	const student = hasRole(user, 'Student') || (!teacher && !parent);
	const first = user?.defaultPersona ?? (teacher ? 'Teacher' : parent ? 'Parent' : 'Student');
	const learning = first === 'Student' && hasRole(user, 'Student');
	const grade = learning ? (user?.studentProfile?.gradeId ?? undefined) : undefined;
	const showSetup = learning && !grade && !user?.studentProfile?.onboardingDismissed;
	const favorites = learning ? (user?.studentProfile?.favoriteSubjectIds ?? []) : [];
	const subjects = useDiscoverSubjects(grade);
	const quizzes = useLearningSuggestions(grade, favorites);
	const assignments = useUpcomingAssignments(student);
	const results = useMyResults();
	const rooms = useOpenRooms(teacher);
	const pending = [...(student ? [assignments] : []), ...(teacher ? [rooms] : []), results];
	const failures = pending.filter((q) => q.isError);
	const next = student ? nextAssignment(assignments.data ?? []) : undefined;
	const recent = results.data?.items ?? [];
	const practice =
		!next && student
			? recent.find(
					(r) => r.answersRevealed && r.incorrectAnswersCount > 0 && !r.assignmentId,
				)
			: undefined;
	const history = recent.filter((r) => r.id !== practice?.id).slice(0, 3);
	const name = user?.displayName?.trim() || user?.userName;
	const teaching = teacher && !!rooms.data?.length && (
		<section className="space-y-3">
			<DiscoverSectionHeaderView title={M.teaching} viewAllTo={R.library + '?tab=sessions'} />
			<div className="divide-y divide-border-subtle rounded-lg border border-border-default bg-surface">
				{rooms.data.map((room) => (
					<div
						key={room.id}
						className="flex flex-wrap items-center justify-between gap-3 p-4"
					>
						<div className="min-w-0">
							<h3 className="font-semibold wrap-anywhere">{room.quizTitle}</h3>
							<p className="text-sm text-text-secondary">
								{M.joined(room.participantCount)}
							</p>
						</div>
						<Button asChild>
							<Link to={R.sessionHost(room.id)}>
								{room.status === 'Waiting' ? M.open : M.resume}
							</Link>
						</Button>
					</div>
				))}
			</div>
		</section>
	);
	const family = parent && (
		<section className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-default bg-surface p-4">
			<h2 className="text-xl font-bold">{M.family}</h2>
			<Button asChild variant="outline">
				<Link to={R.family}>{M.familyLink}</Link>
			</Button>
		</section>
	);
	return (
		<div className="studio-dashboard flex flex-col gap-6">
			<div className="md:-mb-4">
				<PageHeader title={name ? M.greeting(name) : M.title} />
				<div className="mt-4 md:hidden">
					<JoinCodeForm onJoin={(code) => navigate(R.joinSession(code))} />
				</div>
			</div>
			<StudioOverview canManage={teacher} />
			{showSetup && user && <LearningSetupContainer key={`setup-${user.id}`} user={user} />}
			{learning && user && <ResumePracticeContainer key={user.id} userId={user.id} />}
			{failures.length > 0 && (
				<LoadError
					mode="inline"
					message={M.loadError}
					onRetry={() => failures.forEach((q) => void q.refetch())}
				/>
			)}
			{pending.some((q) => q.isLoading) && <Skeleton className="h-24" />}
			{(first === 'Teacher' || first === 'Admin') && teaching}
			{first === 'Parent' && family}
			{(next || practice) && (
				<section className="space-y-3">
					<DiscoverSectionHeaderView title={M.next} />
					<div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-brand-border bg-brand-subtle p-5">
						<div className="min-w-0">
							<h3 className="text-lg font-semibold wrap-anywhere">
								{next?.title ?? practice?.quizTitle}
							</h3>
							{next && (
								<p className="text-sm text-text-secondary">
									{[
										next.classroomName,
										next.dueAt ? M.due(formatDateTime(next.dueAt)) : null,
									]
										.filter(Boolean)
										.join(' / ')}
								</p>
							)}
						</div>
						{next ? (
							<Button asChild>
								<Link to={R.assignment(next.id)}>{M.start}</Link>
							</Button>
						) : (
							practice && (
								<Button asChild>
									<Link to={R.quizResults(practice.quizId, practice.id)}>
										{M.practice}
									</Link>
								</Button>
							)
						)}
					</div>
				</section>
			)}
			{history.length > 0 && (
				<section className="space-y-3">
					<DiscoverSectionHeaderView
						title={M.recent}
						viewAllTo={R.library + '?tab=results'}
					/>
					<div className="divide-y divide-border-subtle rounded-lg border border-border-default bg-surface">
						{history.map((r) => (
							<Link
								key={r.id}
								className="grid items-center gap-2 p-4 text-sm hover:bg-surface-muted lg:grid-cols-[2fr_1fr_0.5fr_1fr_auto]"
								to={R.quizResults(r.quizId, r.id)}
							>
								<h3 className="font-medium wrap-anywhere">{r.quizTitle}</h3>
								<span className="text-text-secondary">
									{formatDateTime(r.attemptedAt)}
								</span>
								<span className="text-text-secondary">
									{formatDuration(r.timeTaken)}
								</span>
								<span>
									{r.answersRevealed && r.maxScore > 0
										? `${formatPoints(r.score)} / ${formatPoints(r.maxScore)} ${localize('pts', 'điểm')}`
										: '—'}
								</span>
								<span className="w-fit rounded-control border px-2 py-1">
									{M.review}
								</span>
							</Link>
						))}
					</div>
				</section>
			)}
			{first !== 'Teacher' && first !== 'Admin' && teaching}
			{first !== 'Parent' && family}
			{learning && !showSetup && (
				<Button asChild className="self-start" variant="outline">
					<Link to={R.settings}>
						{grade
							? localize('Edit grade and interests', 'Đổi lớp và môn yêu thích')
							: M.setup}
					</Link>
				</Button>
			)}
			{(subjects.isError || subjects.isLoading || !!subjects.data?.length) && (
				<section className="space-y-3">
					<DiscoverSectionHeaderView
						title={M.subjectsTitle}
						viewAllTo={grade ? R.subjects + '?gradeId=' + grade : R.subjects}
					/>
					{subjects.isError ? (
						<LoadError
							mode="inline"
							message={M.loadError}
							onRetry={() => void subjects.refetch()}
						/>
					) : subjects.isLoading ? (
						<Skeleton className="h-12" />
					) : (
						<div className="flex flex-wrap gap-2">
							{subjects.data
								?.slice()
								.sort(
									(a, b) =>
										Number(favorites.includes(b.id)) -
										Number(favorites.includes(a.id)),
								)
								.map((s) => (
									<Button
										key={s.id}
										variant="outline"
										size="sm"
										className="max-w-full whitespace-normal"
										asChild
									>
										<Link to={R.subjectDetail(s.slug)}>
											<span className="size-2 rounded-full bg-brand" />
											{subjectLabel(s.name, s.gradeName)}
										</Link>
									</Button>
								))}
						</div>
					)}
				</section>
			)}
			{(quizzes.isLoading || quizzes.isError || !!quizzes.items.length) && (
				<section className="space-y-4">
					<DiscoverSectionHeaderView
						title={grade ? localize('For you', 'Dành cho bạn') : M.recommendedTitle}
						viewAllTo={R.quizzes}
					/>
					<DiscoverQuizzesView
						compact
						quizzes={quizzes.items}
						isLoading={quizzes.isLoading}
						isError={quizzes.isError}
						onRetry={quizzes.retry}
					/>
				</section>
			)}
		</div>
	);
}
export default DiscoverContainer;
