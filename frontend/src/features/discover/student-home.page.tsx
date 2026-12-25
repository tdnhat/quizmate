import { ArrowRight, ClipboardList, Flame, Gamepad2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { useSession } from '@/shared/auth/use-session';
import { ASSIGNMENT_MODE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { formatLocalDateTime } from '@/shared/lib/format';
import { Button, Card, EmptyState, Skeleton, StatusBadge } from '@/shared/ui';
import { subjectCover } from './components/subject-cover';
import { QuizCard } from './components/quiz-card';
import {
	useLearningProgressQuery,
	useMyUpcomingAssignmentsQuery,
	useQuizzesQuery,
	useSubjectsQuery,
} from './discover.api';

export default function StudentHomePage() {
	const { user, activeRole } = useSession();
	const { data: progress, isLoading: progressLoading } = useLearningProgressQuery(
		activeRole === 'Student',
	);
	const { data: assignments, isLoading: assignmentsLoading } = useMyUpcomingAssignmentsQuery(true);
	const { data: subjects, isLoading: subjectsLoading } = useSubjectsQuery();
	const { data: quizzes, isLoading: quizzesLoading } = useQuizzesQuery({ pageNumber: 1, pageSize: 8 });

	const upcoming = assignments?.items[0];
	const allSubjects = subjects?.items ?? [];
	const featured = allSubjects.filter((item, index) =>
		allSubjects.findIndex((other) => subjectCover(other.name) === subjectCover(item.name)) === index,
	);
	const featuredSubjects = [...featured, ...allSubjects.filter((item) => !featured.includes(item))].slice(0, 4);
	const completed = progress?.completedToday ?? 0;
	const goal = progress?.dailyGoal ?? 5;
	const ratio = Math.min(100, Math.round((completed / Math.max(1, goal)) * 100));

	return (
		<div className="space-y-7">
			<div className="grid gap-4 lg:grid-cols-3">
				<Card className="flex items-center justify-between gap-3 bg-linear-to-br from-brand-subtle/40 via-surface-default to-brand-subtle/70 p-4 sm:p-7 lg:col-span-2">
					<div className="min-w-0 space-y-2">
						<p className="type-caption font-semibold text-brand-strong">Mục tiêu học tập hôm nay</p>
						<h1 className="break-words font-display text-2xl font-bold tracking-tight sm:text-4xl">
							Chào {user?.displayName ?? 'bạn'}!
						</h1>
						{progressLoading ? <Skeleton className="h-12 w-full" /> : (
							<>
								<p className="hidden text-sm text-text-subtle sm:block">
									{completed >= goal ? 'Bạn đã hoàn thành mục tiêu hôm nay!' : <>Bạn còn <strong className="text-brand-strong">{goal - completed} bộ đề</strong> để hoàn thành mục tiêu hôm nay.</>}
								</p>
								<div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-2 text-xs font-medium text-text-subtle">
									<span className="type-numeric font-bold text-brand-strong sm:text-lg">{(progress?.totalXp ?? 0).toLocaleString('vi-VN')} XP</span>
									<span className="inline-flex items-center gap-1"><Flame className="size-4 text-warning-default" /> Chuỗi {progress?.streakDays ?? 0} ngày</span>
								</div>
							</>
						)}
					</div>
					{!progressLoading && (
						<div className="relative grid size-20 shrink-0 place-items-center rounded-full bg-surface-default shadow-sm sm:size-28">
							<svg viewBox="0 0 100 100" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
								<circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="8" className="text-surface-muted" />
								<circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap={ratio ? "round" : "butt"} pathLength="100" strokeDasharray={String(ratio) + ' 100'} className="text-brand-default" />
							</svg>
							<div className="text-center"><strong className="type-numeric text-brand-strong sm:text-xl">{completed}/{goal}</strong><p className="text-xs text-text-subtle">Hôm nay</p></div>
						</div>
					)}
				</Card>
				{assignmentsLoading ? <Skeleton className="h-28 w-full" /> : (
					<Card className="order-last flex flex-col justify-between gap-3 p-5 sm:flex-row lg:order-none sm:items-center lg:flex-col lg:items-stretch">
						<div className="min-w-0 space-y-2">
							<Link to={APP_ROUTES.assignments} className="inline-flex items-center gap-2 text-xs font-semibold text-brand-strong">
								<ClipboardList className="size-4" /> Bài tập của tôi
							</Link>
							{upcoming ? (
								<>
									<h2 className="type-h3 line-clamp-2">{upcoming.title}</h2>
									<p className="type-caption text-text-subtle">{upcoming.classroomName} {getEnumLabel(ASSIGNMENT_MODE_LABELS, upcoming.mode, 'Luyện tập')}</p>
									{upcoming.dueAt && <StatusBadge tone="warning" label={'Hạn: ' + formatLocalDateTime(upcoming.dueAt)} />}
								</>
							) : <h2 className="type-h3">Chưa có bài tập sắp đến hạn</h2>}
						</div>
						<Button asChild><Link to={upcoming ? APP_ROUTES.assignment(upcoming.id) : APP_ROUTES.assignments}>
							{upcoming ? 'Làm bài tập ngay' : 'Xem bài tập'} <ArrowRight className="size-4" />
						</Link></Button>
					</Card>
				)}
				<section className="arcade-stage flex items-center justify-between gap-3 rounded-md p-4 lg:col-span-3 lg:px-6">
					<div className="flex items-center gap-3">
						<Gamepad2 className="hidden size-7 shrink-0 text-arcade-star sm:block" aria-hidden="true" />
						<div>
							<p className="text-xs font-semibold uppercase tracking-wide text-arcade-glow">QuizMate Arcade</p>
							<h2 className="font-display font-bold">Mini-game &amp; Đảo Kho Báu</h2>
						</div>
					</div>
					<Button asChild variant="arcade"><Link to={APP_ROUTES.arcade}>Vào Sảnh Game</Link></Button>
				</section>
			</div>

			{/* Featured Subjects */}
			<section className="space-y-3">
				<div className="flex items-center justify-between gap-2">
					<h2 className="type-h2 text-text-default">Môn học nổi bật</h2>
					<Link to={APP_ROUTES.subjects} className="text-sm font-semibold text-brand-strong hover:underline">
						Xem tất cả
					</Link>
				</div>
				{subjectsLoading ? (
					<div className="grid grid-cols-3 gap-3 lg:grid-cols-4">
						<Skeleton className="h-20 w-full" />
						<Skeleton className="h-20 w-full" />
						<Skeleton className="h-20 w-full" />
						<Skeleton className="h-20 w-full" />
					</div>
				) : (
					<div className="grid grid-cols-3 gap-3 lg:grid-cols-4">
						{featuredSubjects.map((subject, index) => (
							<Link key={subject.id} to={APP_ROUTES.subjectDetail(subject.slug)} className={index > 2 ? 'hidden lg:block' : ''}>
								<Card variant="interactive" className="h-full overflow-hidden p-0">
									<img alt="" src={subjectCover(subject.name)} className="mx-auto mt-2 size-10 rounded-control object-cover lg:m-0 lg:aspect-[8/3] lg:h-auto lg:w-full lg:rounded-none" />
									<div className="flex flex-wrap items-center justify-center gap-1 p-2 text-center lg:justify-between lg:p-3 lg:text-left">
										<h3 className="line-clamp-2 text-xs font-bold sm:text-sm">{subject.name}</h3>
										{subject.quizCount != null && <span className="type-caption text-text-muted">{subject.quizCount} đề</span>}
									</div>
								</Card>
							</Link>
						))}
					</div>
				)}
			</section>

			{/* Recommended Quizzes */}
			<section className="space-y-3">
				<div className="flex items-center justify-between gap-2">
					<h2 className="type-h2 text-text-default">Bộ đề gợi ý cho bạn</h2>
					<Link to={APP_ROUTES.quizzesAll} className="text-sm font-semibold text-brand-strong hover:underline">
						Tất cả bộ đề
					</Link>
				</div>
				{quizzesLoading ? (
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
						<Skeleton className="h-60 w-full" />
						<Skeleton className="h-60 w-full" />
						<Skeleton className="h-60 w-full" />
						<Skeleton className="h-60 w-full" />
					</div>
				) : quizzes && quizzes.items.length > 0 ? (
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{quizzes.items.map((quiz) => (
							<QuizCard key={quiz.id} quiz={quiz} />
						))}
					</div>
				) : (
					<EmptyState
						variant="no-data"
						title="Chưa có bộ đề gợi ý"
						description="Khám phá danh mục môn học để tìm bộ đề phù hợp."
					/>
				)}
			</section>
		</div>
	);
}
