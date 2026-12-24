import { QuizCoverView } from '@/features/quizzes';
import { AiChatPanel } from '@/features/ai-chat';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/shared/ui/dialog';
import { interactiveRow } from '@/shared/ui/content-item';
import { ArcadeSuggestion } from '@/features/arcade';
import { subjectLabel } from '@/features/curriculum';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { nextAssignment, useUpcomingAssignments } from '@/features/assignments';
import { useMyResults } from '@/features/library';
import { formatDateTime, formatDuration, formatPoints } from '@/lib/format';
import { useSession } from '@/shared/auth/use-session';
import { activePersona, hasRole } from '@/shared/auth/permissions';
import { Button } from '@/shared/ui/button';
import { JoinCodeForm } from '@/shared/ui/join-code-form';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';

import { DISCOVER_MESSAGES as M } from '../configurations/messages.const';
import { LearningSetupContainer } from '@/features/account';
import { ResumePracticeContainer } from '@/features/quizzes';

import { useDiscoverSubjects, useLearningSuggestions } from '../hooks/discover.queries';
import { DiscoverQuizzesView } from '../views/discover-quizzes.view';
import { DiscoverSectionHeaderView } from '../views/discover-section-header.view';

import { useEffect, useState } from 'react';
import { LearningProgress, useLearning } from '@/features/analytics';
import { BookOpen, ChartLine, Clock, ChevronRight } from '@/shared/icons';
import { TeacherHome } from './teacher-home';
import { ParentHome } from './parent-home';
import { Panel, Go, QueryState, columns } from '../views/dashboard';
import { localize as t } from '@/lib/language';

export function DiscoverContainer() {
	const { user } = useSession();
	const role = activePersona(user);
	const { hash, key } = useLocation();
	useEffect(() => {
		if (!hash) return;
		const el = document.getElementById(hash.slice(1));
		if (hash === '#join' && el instanceof HTMLDetailsElement) {
			el.open = true;
			el.querySelector('input')?.focus();
			return;
		}
		el?.focus({ preventScroll: true });
		el?.scrollIntoView?.({ block: 'start' });
	}, [hash, key]);
	if (!user) return null;
	if (
		role === 'Student' &&
		hash === '#setup' &&
		!user.studentProfile?.gradeId &&
		!user.studentProfile?.onboardingDismissed
	)
		return <LearningSetupContainer standalone user={user} key={user.id} />;
	if (role === 'Parent') return <ParentHome key={user.id} user={user.id} />;
	const name = user.displayName?.trim() || user.userName;
	const greeting = name ? M.greeting(name) : M.title;
	return (
		<div
			className={
				role === 'Student'
					? 'mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6 text-text-primary'
					: 'flex min-w-0 flex-col gap-5 text-text-primary'
			}
		>
			{role === 'Student' ? (
				<StudentHome greeting={greeting} />
			) : role === 'Teacher' ? (
				<section className="flex flex-wrap items-center justify-between gap-4 rounded-container border border-brand-border bg-brand-subtle p-5 lg:p-7">
					<div className="min-w-0 space-y-2">
						<span className="rounded-full bg-surface px-3 py-1 type-caption font-semibold text-brand-strong">
							{user.teacherProfile?.organizationName ||
								t('Teacher workspace', 'Không gian giáo viên')}
						</span>
						<h1 className="type-h1 text-brand-on-subtle wrap-anywhere">{greeting}!</h1>
						<p className="type-small text-text-secondary max-lg:hidden">
							{t(
								'Manage classes, track assignments and host live quizzes.',
								'Quản lý lớp học, bài tập và tổ chức phòng thi Live.',
							)}
						</p>
					</div>
					<div className="flex flex-wrap gap-2">
						<Button variant="outline" asChild>
							<Link to={R.classrooms}>{t('Manage classes', 'Quản lý lớp học')}</Link>
						</Button>
						<Button asChild>
							<Link to={R.hostPicker}>{t('Host live', 'Mở phòng thi Live')}</Link>
						</Button>
					</div>
				</section>
			) : (
				<section className="space-y-6">
					<div>
						<h1 className="type-h1 sm:max-lg:sr-only">
							<span className="sm:hidden">
								{t('Admin overview', 'Tổng quan quản trị')}
							</span>
							<span className="hidden sm:max-lg:inline">
								{t('System administration', 'Quản trị hệ thống')}
							</span>
							<span className="max-lg:hidden">
								{t('System overview', 'Tổng quan quản trị hệ thống')}
							</span>
						</h1>
						<p className="mt-1 text-text-secondary max-lg:hidden">
							{t(
								'Manage quizzes, attempts and curriculum.',
								'Quản lý bộ đề, kết quả toàn hệ thống và chương trình học VN-MOET.',
							)}
						</p>
					</div>
					<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{(
							[
								[
									R.adminQuizzes,
									t('Quiz management', 'Quản trị bộ đề'),
									t(
										'Find quizzes, review visibility and edit in Studio.',
										'Ẩn/hiện, lưu trữ, xem bản nháp & xuất bản →',
									),
								],
								[
									R.adminResults,
									t('Manage results', 'Quản trị kết quả'),
									t(
										'Filter attempts and review individual answers.',
										'Lọc theo Source & IsPassed, xem chi tiết bài nộp →',
									),
								],
								[
									R.adminCurriculum,
									t('Curriculum', 'Chương trình học'),
									t(
										'Manage grades, subjects and topics.',
										'Sắp xếp display-order, nổi bật, kích hoạt và ẩn →',
									),
								],
							] as const
						).map(([url, title, description]) => (
							<Link
								key={url}
								to={url}
								className="group rounded-container border border-border-subtle bg-surface p-4 hover:border-brand-default sm:max-lg:last:col-span-2 lg:min-h-44 lg:p-6"
							>
								<h2 className="flex items-center justify-between gap-3 text-sm font-semibold sm:font-normal sm:text-text-secondary">
									{title}
									<span
										className="sm:hidden text-brand-strong"
										aria-hidden="true"
									>
										›
									</span>
								</h2>
								<p className="mt-1 text-xs text-text-secondary sm:text-lg sm:font-bold sm:text-brand-strong">
									{url === R.adminQuizzes ? (
										<>
											<span className="lg:hidden">
												/api/quizzes/management
											</span>
											<span className="hidden lg:inline">
												GET /api/quizzes/management
											</span>
										</>
									) : url === R.adminResults ? (
										<>
											<span className="sm:hidden">
												{t('Filter', 'Lọc')} Source &amp; IsPassed
											</span>
											<span className="hidden sm:inline">
												<span className="max-lg:hidden">GET </span>
												/api/results
											</span>
										</>
									) : (
										<>
											<span className="sm:hidden">
												{t('Subjects, grades, topics', 'Môn, khối, chủ đề')}
											</span>
											<span className="hidden sm:inline">
												Curriculum / Grade / Subject / Topic
											</span>
										</>
									)}
								</p>
								<p className="mt-3 hidden text-sm text-text-secondary lg:block">
									{description}
								</p>
							</Link>
						))}
					</div>
				</section>
			)}
			{role === 'Teacher' && <TeacherHome />}
		</div>
	);
}
export default DiscoverContainer;
function StudentHome({ greeting }: { greeting: string }) {
	const navigate = useNavigate();
	const { hash } = useLocation();
	const { user } = useSession();
	const learning = hasRole(user, 'Student');
	const grade = learning ? (user?.studentProfile?.gradeId ?? undefined) : undefined;
	const setup = learning && !grade && !user?.studentProfile?.onboardingDismissed;
	const favorites = learning ? (user?.studentProfile?.favoriteSubjectIds ?? []) : [];
	const subjects = useDiscoverSubjects(grade);
	const progress = useLearning({ page: 1, includeResolved: false });
	const { skills, mistakes } = progress;
	const weak = skills.isError ? undefined : skills.data?.weaknesses[0];
	const subjectStats = new Map<number, { correct: number; attempted: number }>();
	if (
		!skills.isError &&
		skills.data?.studentId === user?.id &&
		!skills.data?.hasPendingAnalytics
	) {
		for (const item of skills.data?.items ?? []) {
			const stats = subjectStats.get(item.subjectId) ?? { correct: 0, attempted: 0 };
			stats.correct += item.totalCorrect;
			stats.attempted += item.totalAttempted;
			subjectStats.set(item.subjectId, stats);
		}
	}
	const quizzes = useLearningSuggestions(grade, favorites, weak, user?.id);
	const assignments = useUpcomingAssignments(true);
	const results = useMyResults();
	const next = nextAssignment(assignments.isError ? [] : (assignments.data ?? []));
	const items = results.isError ? [] : (results.data?.items ?? []);
	const mistake =
		!mistakes.isError &&
		!mistakes.isFetching &&
		mistakes.data?.items.find((item) => item.practiceQuestion && !item.isResolved);
	const recent = items.slice(0, 3);
	const suggestions = quizzes.items.filter(
		(item) => item.id !== next?.quizId && (!mistake || item.id !== mistake.quizId),
	);
	const first = suggestions[0];
	const nextPanel = (
		<Panel
			title={next?.dueAt ? t('Due soon', 'Sắp đến hạn') : t('Up next', 'Bài tập cần làm')}
			icon={BookOpen}
		>
			<QueryState query={assignments} />
			{!assignments.isLoading &&
				(next ? (
					<>
						<div className="rounded-control bg-surface-subtle p-3">
							<h3 className="font-semibold">{next.title}</h3>
							<p className="mt-1 text-text-secondary">
								{[
									next.classroomName,
									next.dueAt ? M.due(formatDateTime(next.dueAt)) : null,
								]
									.filter(Boolean)
									.join(' · ')}
							</p>
						</div>
						<Go primary={true} to={R.assignment(next.id)}>
							{M.start}
						</Go>
					</>
				) : mistake ? (
					<>
						<p>
							{t('A question to revisit', 'Câu cần ôn lại')}
							{' · '}
							{mistake.questionText}
						</p>
						<Go to={R.learning + '#mistakes'}>{M.practice}</Go>
					</>
				) : weak && quizzes.weakMatch && first ? (
					<>
						<p>
							{t('Practice a weaker topic', 'Củng cố chủ đề còn yếu')}
							{' ·'} {weak.topicName}
							{' ('}
							{formatPoints(weak.masteryScore)}%)
						</p>
						<Go to={R.quizDetail(first.id)}>{first.title}</Go>
					</>
				) : first ? (
					<>
						<p>
							{favorites.includes(first.subjectId)
								? t('From your favorite subjects', 'Từ môn học yêu thích')
								: t('Start practicing', 'Bắt đầu luyện tập')}{' '}
							{subjectLabel(first.subjectName, first.gradeName)}
						</p>
						<Go to={R.quizDetail(first.id)}>{first.title}</Go>
					</>
				) : (
					<>
						<p className="text-text-secondary">
							{t('No upcoming tasks.', 'Không có bài tập sắp tới.')}
						</p>
						<Go to={R.quizzesAll}>{t('Find a quiz', 'Tìm đề luyện tập')}</Go>
						<Go to={R.assignments}>{t('All assignments', 'Tất cả bài tập')}</Go>
					</>
				))}
		</Panel>
	);
	return (
		<>
			<div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
				<section className="relative flex min-w-0 flex-col justify-center gap-3 rounded-(--radius-hero) border border-border-subtle bg-linear-to-br from-surface-default to-brand-subtle p-4 md:p-7">
					{subjects.data?.[0] && grade && (
						<span className="self-start rounded-full border border-border-subtle bg-surface-default/90 px-3 py-1 type-caption text-brand-strong backdrop-blur-sm">
							VN-MOET · {subjects.data[0].gradeName}
						</span>
					)}
					<h1 className="pr-20 type-h1 wrap-anywhere md:pr-32">{greeting}!</h1>
					{user && <LearningProgress user={user.id} hero={true} />}
				</section>
				{nextPanel}
			</div>
			{learning && user && <ResumePracticeContainer key={user.id} userId={user.id} />}
			{(subjects.isError || subjects.isLoading || !!subjects.data?.length) && (
				<section className="space-y-3">
					<DiscoverSectionHeaderView
						title={t('Featured subjects', 'Môn học nổi bật')}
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
						<div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
							{subjects.data
								?.slice()
								.sort(
									(item, other) =>
										Number(favorites.includes(other.id)) -
										Number(favorites.includes(item.id)),
								)
								.slice(0, 4)
								.map((item, index) => {
									const stats = subjectStats.get(item.id),
										accuracy =
											stats && stats.attempted > 0
												? Math.round(
														(stats.correct * 100) / stats.attempted,
													)
												: null;
									return (
										<Link
											key={item.id}
											to={R.subjectDetail(item.slug)}
											className={
												'min-w-0 overflow-hidden rounded-container border border-border-subtle bg-surface-default hover:border-brand-default ' +
												(index >= 2 ? 'hidden lg:block' : '')
											}
										>
											<div className="relative aspect-[2.4]">
												<QuizCoverView
													illustrated={true}
													quiz={{
														id: item.id,
														subjectName: item.name,
														subjectSlug: item.slug,
														thumbnail: null,
														primaryTopicName: null,
													}}
												/>
											</div>
											<div className="flex flex-wrap items-center justify-between gap-1 p-3">
												<strong className="type-small">
													{subjectLabel(item.name, item.gradeName, false)}
												</strong>
												{item.publicQuizCount != null && (
													<span className="type-caption text-text-subtle">
														{item.publicQuizCount} {t('quizzes', 'đề')}
													</span>
												)}
											</div>
											{accuracy !== null && (
												<div className="space-y-1 px-3 pb-3">
													<div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
														<div
															className="h-full bg-brand-default"
															style={{ width: accuracy + '%' }}
														/>
													</div>
													<p className="hidden type-caption text-text-subtle md:block">
														{t('Correct answers', 'Tỷ lệ đúng')}
														{' ·'} {accuracy}%
													</p>
												</div>
											)}
										</Link>
									);
								})}
						</div>
					)}
				</section>
			)}
			{setup && (
				<Link className="self-start underline" to="#setup">
					{M.setup}
				</Link>
			)}
			<DiscoverQuizzesView
				quizzes={next || mistake ? suggestions : suggestions.slice(1)}
				isLoading={quizzes.isLoading}
				isError={quizzes.isError}
				onRetry={quizzes.retry}
			/>
			<details
				id="join"
				tabIndex={-1}
				open={hash === '#join'}
				className="scroll-mt-20 rounded-container border border-border-subtle bg-surface-default p-4"
			>
				<summary className="cursor-pointer font-semibold">
					{t('Join Live with a code', 'Vào phòng Live bằng mã')}
				</summary>
				<JoinCodeForm
					className="mt-3 max-w-md"
					onJoin={(item) => navigate(R.joinSession(item))}
				/>
			</details>
			<div className={columns}>
				{learning && user && <StudyTutor key={user.id} />}
				<SkillSummary progress={progress} />
			</div>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<Go to={R.quizzes}>{t('Explore all quizzes', 'Khám phá tất cả đề')}</Go>
				{weak && <ArcadeSuggestion topicId={weak.topicId} />}
			</div>
			{setup && user && (
				<div id="setup" tabIndex={-1} className="scroll-mt-20">
					<LearningSetupContainer key={'setup-' + user.id} user={user} />
				</div>
			)}
			<QueryState query={results} />
			{recent.length > 0 && (
				<section className="space-y-3">
					<DiscoverSectionHeaderView
						title={M.recent}
						viewAllTo={R.library + '?tab=results'}
					/>
					<div className="grid gap-2">
						{recent.map((item) => (
							<Link
								key={item.id}
								className={
									interactiveRow +
									' wrap-anywhere grid-cols-[1fr_auto] lg:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_auto_auto]'
								}
								to={R.quizResults(item.quizId, item.id)}
							>
								<h3 className="font-semibold wrap-anywhere max-lg:col-span-2">
									{item.quizTitle}
								</h3>
								<span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary max-lg:col-span-2">
									{formatDateTime(item.attemptedAt)}
									<span className="inline-flex items-center gap-1">
										<Clock aria-hidden="true" className="size-3.5" />
										{formatDuration(item.timeTaken)}
									</span>
								</span>
								<span className="font-semibold tabular-nums lg:px-2">
									{item.answersRevealed && item.maxScore > 0
										? `${formatPoints(item.score)} / ${formatPoints(item.maxScore)} ${t('pts', 'điểm')}`
										: '—'}
								</span>
								<span className="inline-flex items-center gap-1 rounded-control border border-border-control bg-surface-muted px-2 py-1.5 text-xs font-semibold">
									{M.review}
									<ChevronRight aria-hidden="true" className="size-4" />
								</span>
							</Link>
						))}
					</div>
				</section>
			)}
			{learning && !setup && (
				<Button asChild={true} className="self-start" variant="outline">
					<Link to={R.settings}>
						{grade
							? t('Edit grade and interests', 'Đổi lớp và môn yêu thích')
							: M.setup}
					</Link>
				</Button>
			)}
		</>
	);
}
function SkillSummary({ progress }: { progress: ReturnType<typeof useLearning> }) {
	const { skills, mistakes } = progress;
	const data = skills.isError ? undefined : skills.data;
	const weak = data?.weaknesses[0];
	return (
		<section className="flex min-w-0 items-center gap-4 rounded-container border border-brand-border bg-brand-subtle p-5">
			<ChartLine
				className="size-14 shrink-0 rounded-container bg-surface p-3 text-brand-strong"
				aria-hidden="true"
			/>
			<div className="min-w-0 space-y-2 wrap-anywhere">
				<h2 className="type-h3">{t('Skill map', 'Bản đồ kỹ năng')}</h2>
				<QueryState query={skills} />
				{data && (
					<p className="text-sm text-text-secondary" role="status">
						{data.hasPendingAnalytics
							? t('Updating skills…', 'Đang cập nhật kỹ năng…')
							: weak
								? weak.topicName + ' · ' + formatPoints(weak.masteryScore) + '%'
								: t('Track progress by topic.', 'Theo dõi tiến độ từng chủ đề.')}
					</p>
				)}
				<QueryState query={mistakes} />
				<div className="flex flex-wrap items-center gap-3">
					<Go to={R.learning}>{t('My progress', 'Xem tiến độ')}</Go>
					<Link className="text-sm font-medium underline" to={R.learning + '#mistakes'}>
						{t('Mistake notebook', 'Sổ tay câu sai')}
						{!mistakes.isError && mistakes.data && ' · ' + mistakes.data.totalCount}
					</Link>
				</div>
			</div>
		</section>
	);
}
function StudyTutor() {
	const [open, setOpen] = useState(false),
		title = t('Study Tutor AI', 'Gia sư AI'),
		description = t(
			'Ask for a hint or a step-by-step explanation.',
			'Hỏi về phần chưa hiểu hoặc xin gợi ý giải bài từng bước.',
		);
	return (
		<section className="flex flex-wrap items-center gap-4 rounded-container border border-border-subtle bg-surface-default p-5">
			<div className="min-w-0 flex-1 basis-48 space-y-2">
				<h2 className="type-h3">{title}</h2>
				<p className="text-sm text-text-secondary">{description}</p>
				<Button variant="outline" onClick={() => setOpen(true)}>
					{t('Start a chat', 'Trò chuyện ngay')}
					{' →'}
				</Button>
			</div>
			{open && (
				<Dialog open={open} onOpenChange={setOpen}>
					<DialogContent className="h-dvh! max-h-dvh! max-w-full! rounded-none! border-0 p-0!">
						<DialogHeader className="sr-only">
							<DialogTitle>{title}</DialogTitle>
							<DialogDescription>{description}</DialogDescription>
						</DialogHeader>
						<AiChatPanel mode="StudyTutor" topicId={null} title={title} />
					</DialogContent>
				</Dialog>
			)}
		</section>
	);
}
