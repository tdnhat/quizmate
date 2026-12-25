import * as React from 'react';
import { BookOpen, ClipboardList, Flame, Radio, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { useSession } from '@/shared/auth/use-session';
import { ASSIGNMENT_MODE_LABELS, getEnumLabel } from '@/shared/constants/enums';
import { formatJoinCode, formatLocalDateTime } from '@/shared/lib/format';
import { Button, Card, EmptyState, Input, Skeleton, StatusBadge } from '@/shared/ui';
import { QuizCard } from './components/quiz-card';
import {
	useLearningProgressQuery,
	useMyUpcomingAssignmentsQuery,
	useQuizzesQuery,
	useSubjectsQuery,
} from './discover.api';

export default function StudentHomePage() {
	const { user, activeRole } = useSession();
	const navigate = useNavigate();
	const [joinCode, setJoinCode] = React.useState('');

	const { data: progress, isLoading: progressLoading } = useLearningProgressQuery(
		activeRole === 'Student',
	);
	const { data: assignments, isLoading: assignmentsLoading } = useMyUpcomingAssignmentsQuery(true);
	const { data: subjects, isLoading: subjectsLoading } = useSubjectsQuery();
	const { data: quizzes, isLoading: quizzesLoading } = useQuizzesQuery({ pageNumber: 1, pageSize: 8 });

	const handleJoin = (event: React.FormEvent) => {
		event.preventDefault();
		const code = formatJoinCode(joinCode);
		if (code.length < 4) return;
		navigate(APP_ROUTES.joinSession(code));
	};

	const completed = progress?.completedToday ?? 0;
	const goal = progress?.dailyGoal ?? 5;
	const ratio = Math.min(100, Math.round((completed / Math.max(1, goal)) * 100));

	return (
		<div className="space-y-7">
			{/* Greeting + Quick Join */}
			<div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
				<div>
					<h1 className="type-h1 text-text-default">
						Chào {user?.displayName ?? 'bạn'}
					</h1>
					<p className="mt-1 text-sm text-text-subtle">
						Hôm nay bạn muốn luyện tập chủ đề nào?
					</p>
				</div>
				<form onSubmit={handleJoin} className="flex items-center gap-2">
					<label htmlFor="home-join-code" className="sr-only">
						Mã tham gia phòng thi Live
					</label>
					<Input
						id="home-join-code"
						value={joinCode}
						onChange={(e) => setJoinCode(e.target.value)}
						placeholder="Nhập Mã tham gia"
						className="join-code-display w-44"
					/>
					<Button type="submit" variant="primary">
						<Radio className="size-4" aria-hidden="true" />
						<span>Vào phòng</span>
					</Button>
				</form>
			</div>

			{/* Daily Goal Progress */}
			{progressLoading ? (
				<Skeleton className="h-28 w-full" />
			) : (
				<Card className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3 sm:items-center">
					<div className="space-y-2 sm:col-span-2">
						<div className="flex items-center justify-between gap-2">
							<span className="text-sm font-semibold text-text-default">
								Mục tiêu học tập hôm nay
							</span>
							<span className="type-numeric text-sm font-bold text-brand-strong">
								{completed}/{goal} bộ đề
							</span>
						</div>
						<div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
							<div
								className="h-full rounded-full bg-brand-default transition-all"
								style={{ width: `${ratio}%` }}
							/>
						</div>
					</div>
					<div className="flex items-center justify-around gap-3 border-t border-border-subtle pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
						<div className="text-center">
							<div className="inline-flex items-center gap-1 text-warning-default">
								<Flame className="size-4" aria-hidden="true" />
								<span className="type-numeric text-lg font-bold">
									{progress?.streakDays ?? 0}
								</span>
							</div>
							<p className="type-caption text-text-muted">Ngày liên tiếp</p>
						</div>
						<div className="text-center">
							<div className="inline-flex items-center gap-1 text-brand-strong">
								<Sparkles className="size-4" aria-hidden="true" />
								<span className="type-numeric text-lg font-bold">
									{progress?.totalXp ?? 0}
								</span>
							</div>
							<p className="type-caption text-text-muted">Điểm XP</p>
						</div>
					</div>
				</Card>
			)}

			{/* Upcoming Assignments */}
			<section className="space-y-3">
				<div className="flex items-center justify-between gap-2">
					<h2 className="type-h2 text-text-default">Bài tập sắp đến hạn</h2>
					<Link to={APP_ROUTES.assignments} className="text-sm font-semibold text-brand-strong hover:underline">
						Xem tất cả
					</Link>
				</div>
				{assignmentsLoading ? (
					<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
						<Skeleton className="h-24 w-full" />
						<Skeleton className="h-24 w-full" />
					</div>
				) : assignments && assignments.items.length > 0 ? (
					<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
						{assignments.items.map((item) => (
							<Link key={item.id} to={APP_ROUTES.assignment(item.id)}>
								<Card variant="interactive" className="flex items-start justify-between gap-3 p-4">
									<div className="flex items-start gap-3 min-w-0">
										<div className="flex size-10 shrink-0 items-center justify-center rounded-control bg-brand-subtle text-brand-strong">
											<ClipboardList className="size-5" aria-hidden="true" />
										</div>
										<div className="min-w-0">
											<p className="truncate font-semibold text-text-default">{item.title}</p>
											<p className="type-caption text-text-subtle">
												{item.classroomName ? `${item.classroomName} · ` : ''}
												Hạn: {item.dueAt ? formatLocalDateTime(item.dueAt) : 'Không giới hạn'}
											</p>
										</div>
									</div>
									<StatusBadge label={getEnumLabel(ASSIGNMENT_MODE_LABELS, item.mode, 'Luyện tập')} tone="info" />
								</Card>
							</Link>
						))}
					</div>
				) : (
					<EmptyState
						variant="no-data"
						title="Chưa có bài tập sắp đến hạn"
						description="Bạn có thể tự luyện các bộ đề gợi ý bên dưới để duy trì chuỗi học tập."
					/>
				)}
			</section>

			{/* Featured Subjects */}
			<section className="space-y-3">
				<div className="flex items-center justify-between gap-2">
					<h2 className="type-h2 text-text-default">Môn học nổi bật</h2>
					<Link to={APP_ROUTES.subjects} className="text-sm font-semibold text-brand-strong hover:underline">
						Xem danh mục
					</Link>
				</div>
				{subjectsLoading ? (
					<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
						<Skeleton className="h-20 w-full" />
						<Skeleton className="h-20 w-full" />
						<Skeleton className="h-20 w-full" />
						<Skeleton className="h-20 w-full" />
					</div>
				) : (
					<div className="flex gap-3 overflow-x-auto pb-1 lg:grid lg:grid-cols-4">
						{(subjects?.items ?? []).slice(0, 8).map((subject) => (
							<Link
								key={subject.id}
								to={APP_ROUTES.subjectDetail(subject.slug)}
								className="min-w-[200px] shrink-0 lg:min-w-0"
							>
								<Card variant="interactive" className="flex items-center gap-3 p-4">
									<span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-brand-subtle text-brand-strong">
										<BookOpen className="size-5" aria-hidden="true" />
									</span>
									<span className="truncate text-sm font-semibold text-text-default">
										{subject.name}
									</span>
								</Card>
							</Link>
						))}
					</div>
				)}
			</section>

			{/* Recommended Quizzes */}
			<section className="space-y-3">
				<div className="flex items-center justify-between gap-2">
					<h2 className="type-h2 text-text-default">Bộ đề gợi ý</h2>
					<Link to={APP_ROUTES.quizzesAll} className="text-sm font-semibold text-brand-strong hover:underline">
						Tất cả bộ đề
					</Link>
				</div>
				{quizzesLoading ? (
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
						<Skeleton className="h-60 w-full" />
						<Skeleton className="h-60 w-full" />
						<Skeleton className="h-60 w-full" />
						<Skeleton className="h-60 w-full" />
					</div>
				) : quizzes && quizzes.items.length > 0 ? (
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
