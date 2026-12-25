import * as React from 'react';
import { ArrowRight, ChevronRight, ClipboardList, Flame, Gamepad2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { NotificationBellButton, StudentJoinLiveButton } from '@/layouts/app-shell';
import { TopbarSearchInput, TopbarSlot } from '@/layouts/topbar-context';
import { useSession } from '@/shared/auth/use-session';
import { ASSIGNMENT_MODE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { formatLocalDateTime } from '@/shared/lib/format';
import { Button, Card, EmptyState, ProgressRing, Skeleton, StatusBadge } from '@/shared/ui';
import { subjectCover } from './components/subject-cover';
import { QuizCard } from './components/quiz-card';
import {
	useLearningProgressQuery,
	useMyUpcomingAssignmentsQuery,
	useQuizzesQuery,
	useSubjectsQuery,
} from './discover.api';

export default function StudentHomePage() {
	const navigate = useNavigate();
	const { user, activeRole } = useSession();
	const { data: progress, isLoading: progressLoading } = useLearningProgressQuery(
		activeRole === 'Student',
	);
	const { data: assignments, isLoading: assignmentsLoading } = useMyUpcomingAssignmentsQuery(true);
	const { data: subjects, isLoading: subjectsLoading } = useSubjectsQuery();
	const { data: quizzes, isLoading: quizzesLoading } = useQuizzesQuery({ pageNumber: 1, pageSize: 6 });

	const handleSearchSubmit = React.useCallback(
		(query: string) => {
			navigate(query ? `${APP_ROUTES.quizzesAll}?${new URLSearchParams({ q: query })}` : APP_ROUTES.quizzesAll);
		},
		[navigate],
	);

	const topbarLeft = React.useMemo(
		() => (
			<TopbarSearchInput
				placeholder="Tìm bộ đề, môn học hoặc chủ đề..."
				ariaLabel="Tìm bộ đề, môn học hoặc chủ đề"
				shortcutHint="⌘K"
				onSubmit={handleSearchSubmit}
			/>
		),
		[handleSearchSubmit],
	);

	const topbarRight = React.useMemo(
		() => (
			<>
				<StudentJoinLiveButton />
				<NotificationBellButton />
			</>
		),
		[],
	);

	const upcoming = assignments?.items[0];
	const allSubjects = subjects?.items ?? [];
	const featured = allSubjects.filter((item, index) =>
		allSubjects.findIndex((other) => subjectCover(other.name) === subjectCover(item.name)) === index,
	);
	const featuredSubjects = [...featured, ...allSubjects.filter((item) => !featured.includes(item))].slice(0, 4);
	const completed = progress?.completedToday ?? 0;
	const goal = progress?.dailyGoal ?? 5;

	return (
		<div className="space-y-7">
			<TopbarSlot left={topbarLeft} right={topbarRight} />

			{/* Welcome Hero + Upcoming Assignment */}
			<section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
				<Card variant="hero-tinted" padding="none" className="flex items-center justify-between gap-4 p-4 sm:gap-6 sm:p-7 lg:col-span-8">
					<div className="min-w-0 flex-1 space-y-4">
						<div className="space-y-1.5">
							<span className="inline-flex items-center gap-1.5 rounded-full border border-brand-default/20 bg-surface-default px-3 py-1 text-[11px] font-semibold text-brand-strong">
								<span className="size-1.5 rounded-full bg-success-default" aria-hidden="true" />
								Mục tiêu học tập hôm nay
							</span>
							<h1 className="type-h1 break-words pt-1 text-text-default">
								Chào {user?.displayName ?? 'bạn'}!
							</h1>
							{progressLoading ? (
								<Skeleton className="h-5 w-64 max-w-full" />
							) : (
								<p className="text-type-small text-text-subtle">
									{completed >= goal ? (
										'Bạn đã hoàn thành mục tiêu hôm nay!'
									) : (
										<>
											Bạn còn <strong className="text-brand-strong">{goal - completed} bộ đề</strong> nữa là hoàn thành mục tiêu hôm nay.
										</>
									)}
								</p>
							)}
						</div>
						{progressLoading ? (
							<Skeleton className="h-11 w-56 max-w-full" />
						) : (
							<div className="flex flex-wrap items-center gap-5 pt-1">
								<div>
									<p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">Tổng XP</p>
									<p className="type-h2 type-numeric text-brand-strong">
										{(progress?.totalXp ?? 0).toLocaleString('vi-VN')}
									</p>
								</div>
								<div className="hidden h-8 w-px bg-border-subtle sm:block" aria-hidden="true" />
								<div>
									<p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">Chuỗi học tập</p>
									<p className="inline-flex items-center gap-1.5 type-h3 type-numeric text-text-default">
										<Flame className="size-4 text-warning-default" aria-hidden="true" />
										{progress?.streakDays ?? 0} ngày liên tiếp
									</p>
								</div>
							</div>
						)}
					</div>
					{progressLoading ? (
						<Skeleton className="size-28 shrink-0 rounded-full sm:size-32" />
					) : (
						<ProgressRing
							size="md"
							value={completed}
							max={goal}
							centerValue={`${completed}/${goal}`}
							centerLabel="Hôm nay"
							ariaLabel={`Tiến độ mục tiêu hôm nay: ${completed} trên ${goal} bộ đề`}
						/>
					)}
				</Card>

				{assignmentsLoading ? (
					<Skeleton className="h-48 w-full rounded-hero lg:col-span-4" />
				) : (
					<Card variant="hero" className="flex flex-col justify-between gap-4 p-6 lg:col-span-4">
						<div className="min-w-0 space-y-2.5">
							{upcoming ? (
								<>
									<div className="flex flex-wrap items-center justify-between gap-2">
										<StatusBadge tone="warning" label="Sắp đến hạn" />
										{upcoming.dueAt && (
											<span className="type-numeric text-xs font-semibold text-warning-default">
												{formatLocalDateTime(upcoming.dueAt)}
											</span>
										)}
									</div>
									<h2 className="type-h3 line-clamp-2 text-text-default">{upcoming.title}</h2>
									<p className="type-caption font-normal text-text-subtle">
										{[upcoming.classroomName, `Chế độ ${getEnumLabel(ASSIGNMENT_MODE_LABELS, upcoming.mode, 'Luyện tập')}`]
											.filter(Boolean)
											.join(' · ')}
									</p>
								</>
							) : (
								<>
									<div className="flex flex-wrap items-center justify-between gap-2">
										<Link to={APP_ROUTES.assignments} className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-strong hover:underline">
											<ClipboardList className="size-4" aria-hidden="true" />
											Bài tập của tôi
										</Link>
									</div>
									<h2 className="type-h3 text-text-default">Chưa có bài tập sắp đến hạn</h2>
									<p className="type-caption font-normal text-text-subtle">
										Các bài tập mới giao từ giáo viên sẽ hiển thị ngay tại đây.
									</p>
								</>
							)}
						</div>
						<Button asChild size="lg" className="w-full">
							<Link to={upcoming ? APP_ROUTES.assignment(upcoming.id) : APP_ROUTES.assignments}>
								<span>{upcoming ? 'Làm bài tập ngay' : 'Xem bài tập'}</span>
								<ArrowRight className="size-4" aria-hidden="true" />
							</Link>
						</Button>
					</Card>
				)}
			</section>

			{/* Compact Arcade Game Callout */}
			<section className="flex flex-wrap items-center justify-between gap-4 rounded-hero bg-gradient-to-r from-arcade-stage-deep via-arcade-stage-mid to-brand-strong px-5 py-4 text-white shadow-card sm:px-7 sm:py-5">
				<div className="flex items-center gap-4">
					<span className="hidden size-12 shrink-0 items-center justify-center rounded-overlay border border-arcade-glow/30 bg-arcade-glow/20 text-arcade-star sm:flex">
						<Gamepad2 className="size-7" aria-hidden="true" />
					</span>
					<div>
						<p className="text-[11px] font-bold uppercase tracking-wider text-arcade-glow">
							QuizMate Arcade · Đổi gió sau giờ ôn
						</p>
						<h2 className="type-h3 text-white">Mini-game &amp; Đảo Kho Báu</h2>
					</div>
				</div>
				<Button asChild variant="arcade">
					<Link to={APP_ROUTES.arcade}>Vào Sảnh Game</Link>
				</Button>
			</section>

			{/* Featured Subjects */}
			<section className="space-y-4">
				<div className="flex items-end justify-between gap-3">
					<div>
						<h2 className="type-h2 text-text-default">Môn học nổi bật</h2>
						<p className="type-caption font-normal text-text-muted">
							Dựa trên chương trình và khối lớp của bạn
						</p>
					</div>
					<Link to={APP_ROUTES.subjects} className="inline-flex shrink-0 items-center gap-0.5 text-type-small font-semibold text-brand-strong hover:underline">
						<span>Xem tất cả</span>
						<ChevronRight className="size-4" aria-hidden="true" />
					</Link>
				</div>
				{subjectsLoading ? (
					<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
						<Skeleton className="h-36 w-full rounded-container" />
						<Skeleton className="h-36 w-full rounded-container" />
						<Skeleton className="h-36 w-full rounded-container" />
						<Skeleton className="h-36 w-full rounded-container" />
					</div>
				) : (
					<div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
						{featuredSubjects.map((subject) => {
							const quizCount = subject.publicQuizCount ?? subject.quizCount;
							return (
								<Link
									key={subject.id}
									to={APP_ROUTES.subjectDetail(subject.slug)}
									className="group block h-full rounded-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
								>
									<Card variant="interactive" padding="none" className="h-full overflow-hidden">
										<div className="h-24 w-full overflow-hidden bg-brand-subtle">
											<img
												alt=""
												src={subjectCover(subject.name)}
												className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
											/>
										</div>
										<div className="flex items-center justify-between gap-2 p-4">
											<h3 className="line-clamp-1 text-type-small font-semibold text-text-default">
												{subject.name}
											</h3>
											{quizCount != null && (
												<span className="shrink-0 type-numeric text-[11px] font-medium text-text-muted">
													{quizCount} đề
												</span>
											)}
										</div>
									</Card>
								</Link>
							);
						})}
					</div>
				)}
			</section>

			{/* Recommended Quizzes */}
			<section className="space-y-4">
				<div className="flex items-center justify-between gap-3">
					<h2 className="type-h2 text-text-default">Bộ đề gợi ý cho bạn</h2>
					<Link to={APP_ROUTES.quizzesAll} className="inline-flex shrink-0 items-center gap-0.5 text-type-small font-semibold text-brand-strong hover:underline">
						<span>Khám phá thêm</span>
						<ChevronRight className="size-4" aria-hidden="true" />
					</Link>
				</div>
				{quizzesLoading ? (
					<div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
						<Skeleton className="h-64 w-full rounded-container" />
						<Skeleton className="h-64 w-full rounded-container" />
						<Skeleton className="h-64 w-full rounded-container" />
					</div>
				) : quizzes && quizzes.items.length > 0 ? (
					<div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
