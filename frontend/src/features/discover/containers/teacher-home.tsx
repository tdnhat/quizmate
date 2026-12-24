import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminRecent, QuizStatusBadge } from '@/features/quizzes';
import { useMyQuizzes } from '@/features/library';
import { useBankItems } from '@/features/question-bank';
import { useClassrooms } from '@/features/classrooms';
import { useManagedSubmissions, useAssignments, type Assignment } from '@/features/assignments';
import { APP_ROUTES as R } from '@/config/app-routes';
import { localize as t } from '@/lib/language';
import { formatPoints, formatDateTime } from '@/lib/format';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { BookOpen, SquarePen, ClipboardList, ChartLine, School, UsersRound } from '@/shared/icons';
import { Panel, Go, QueryState, triples, row } from '../views/dashboard';
import { useOpenRooms } from '../hooks/discover.queries';
import { DISCOVER_MESSAGES as M } from '../configurations/messages.const';

export function TeacherHome({ admin = false }: { admin?: boolean }) {
	const projects = useMyQuizzes({
		page: 1,
		pageSize: 20,
		sortBy: 'createdAt',
		isDescending: true,
	});
	const draft = projects.data?.items.find(
		(q) => q.status === 'Draft' || (q.status === 'Published' && q.hasUnpublishedChanges),
	);
	const bank = useBankItems({ scope: 'mine', page: 1, pageSize: 20 });
	const classes = useClassrooms(true, {
		page: 1,
		pageSize: 20,
		search: '',
		includeArchived: false,
	});
	const rooms = useOpenRooms(true);
	const [selected, select] = useState<number>();
	const list = classes.isError ? undefined : classes.data;
	const current = list?.items.find((c) => c.id === selected) ?? list?.items[0];
	const tasks = useAssignments(current?.id ?? 0, { page: 1, pageSize: 3 }, !!current);
	const submitted = tasks.isError
		? undefined
		: tasks.data?.items.find((a) => a.canManage && a.submissionCount > 0);
	return (
		<>
			{admin ? (
				<AdminRecent
					projects={projects.isError ? undefined : projects.data?.totalCount}
					questions={bank.isError ? undefined : bank.data?.totalCount}
					classes={list?.totalCount}
				/>
			) : (
				<>
					{current && current.pendingMemberCount > 0 && (
						<Link
							className="block rounded-container border border-warning bg-warning-subtle px-5 py-3 type-small text-warning-foreground"
							to={R.classroom(current.id)}
						>
							{current.name} · {current.pendingMemberCount}{' '}
							{t('students awaiting approval', 'học sinh đang chờ duyệt')} →
						</Link>
					)}
					<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
						{(
							[
								[
									R.classrooms,
									t('Active classes', 'Lớp đang dạy'),
									list?.totalCount,
								],
								[
									R.library,
									t('Quiz library', 'Thư viện đề thi'),
									projects.isError ? undefined : projects.data?.totalCount,
								],
								[
									R.library + '?tab=sessions',
									t('Open rooms', 'Phòng đang mở'),
									rooms.isError ? undefined : rooms.data?.length,
								],
								[
									R.questionBank,
									t('Question bank', 'Ngân hàng câu hỏi'),
									bank.isError ? undefined : bank.data?.totalCount,
								],
							] as const
						).map(([to, label, count]) => (
							<Link
								key={to}
								to={to}
								className="flex min-w-0 flex-col justify-between gap-1 rounded-container border border-border-control bg-surface p-4 hover:border-brand-default"
							>
								<span className="text-sm font-medium text-text-secondary">
									{label}
								</span>
								<strong className="type-h2 text-brand-strong tabular-nums">
									{count ?? '—'}
								</strong>
							</Link>
						))}
					</div>
				</>
			)}
			<QueryState query={projects} />
			<QueryState query={bank} />
			<div className="grid items-start gap-4 lg:grid-cols-12">
				{!admin && (
					<>
						<div className="min-w-0 max-sm:order-2 lg:col-span-7">
							<Panel title={t('My classes', 'Lớp học phụ trách')} icon={School}>
								<QueryState query={classes} />
								{list?.items.slice(0, 4).map((c) => (
									<Link
										className="flex items-center justify-between gap-3 border-b py-3 hover:text-brand-strong"
										to={R.classroom(c.id)}
										key={c.id}
									>
										<div className="min-w-0 wrap-anywhere">
											<strong>{c.name}</strong>
											<p className="type-small text-text-secondary">
												{c.activeMemberCount} {t('students', 'học sinh')}
												{c.joinCode && (
													<span className="ml-2 font-mono font-semibold text-brand-strong">
														{c.joinCode}
													</span>
												)}
											</p>
										</div>
										<span
											className={
												'shrink-0 rounded-full px-3 py-1 type-caption font-semibold ' +
												(c.pendingMemberCount
													? 'bg-warning-subtle text-warning-foreground'
													: 'bg-success-subtle text-success-foreground')
											}
										>
											{c.pendingMemberCount
												? c.pendingMemberCount + t(' pending', ' chờ duyệt')
												: t('Active', 'Đang mở')}
										</span>
									</Link>
								))}
								<Go to={R.classrooms}>{t('All classes', 'Tất cả lớp')}</Go>
							</Panel>
						</div>
						<div className="min-w-0 lg:col-span-5">
							<RecentWork />
						</div>
					</>
				)}
				<div className="contents max-sm:[&>section]:order-3 lg:[&>section]:col-span-6">
					<Panel
						title={
							current
								? t('Assignments · ', 'Bài giao · ') + current.name
								: t('Classes & assignments', 'Lớp học và bài tập đang diễn ra')
						}
						icon={School}
						id="grading"
					>
						{current && list && (
							<section
								aria-label={t('Choose class', 'Chọn lớp')}
								className="flex min-w-0 flex-wrap items-center gap-2"
							>
								{list.items.length <= 4 ? (
									list.items.map((c) => (
										<button
											key={c.id}
											type="button"
											aria-pressed={c.id === current.id}
											onClick={() => select(c.id)}
											className="min-h-11 rounded-pill border border-border-control bg-surface px-4 text-sm font-semibold wrap-anywhere aria-pressed:border-brand aria-pressed:bg-brand-subtle aria-pressed:text-brand-on-subtle"
										>
											{c.name}
										</button>
									))
								) : (
									<SelectField
										aria-label={t('Class', 'Lớp học')}
										value={current.id}
										onChange={(v) => select(Number(v))}
									>
										{list?.items.map((c) => (
											<SelectOption key={c.id} value={c.id}>
												{c.name} · {c.activeMemberCount}{' '}
												{t('students', 'học sinh')}
											</SelectOption>
										))}
									</SelectField>
								)}
								<Link
									className="inline-flex min-h-11 items-center rounded-control border border-border-control px-3 text-sm font-semibold hover:bg-surface-muted sm:ms-auto"
									to={R.classroom(current.id)}
								>
									{t('Class details', 'Chi tiết lớp')} ·{' '}
									{current.activeMemberCount} {t('students', 'học sinh')}
								</Link>
							</section>
						)}
						{admin && <QueryState query={classes} />}
						{list && !current && (
							<p>{t('No active classes.', 'Chưa có lớp đang hoạt động.')}</p>
						)}
						{current && (
							<>
								<QueryState query={tasks} />
								{!tasks.isError && tasks.data && (
									<ClassWork items={tasks.data.items} />
								)}
							</>
						)}
						<Go to={R.submissions}>{t('All submissions', 'Tất cả bài nộp')}</Go>
						<Go primary={admin && !current} to={R.classrooms}>
							{t('Manage all classes', 'Quản lý tất cả lớp')}
						</Go>
					</Panel>

					<Panel
						id="reports"
						title={t('Teaching tasks', 'Việc cần xử lý')}
						icon={ChartLine}
					>
						{current ? (
							<>
								{submitted && (
									<div className="space-y-2 border-b border-border-subtle pb-3 wrap-anywhere">
										<h3 className="font-semibold">
											{t('Review submissions', 'Xem lại bài nộp')} ·{' '}
											{submitted.submissionCount}
										</h3>
										<p>{submitted.title}</p>
										<div className="ms-auto flex justify-end">
											<Go to={R.assignment(submitted.id)}>
												{t('View details', 'Xem chi tiết')}
											</Go>
										</div>
									</div>
								)}
								<p>
									{current.name} · {current.activeMemberCount}{' '}
									{t('students', 'học sinh')}
								</p>
								<Go to={R.heatmap(current.id)}>
									{t('View class skills', 'Xem kỹ năng cả lớp')}
								</Go>
							</>
						) : (
							<Go to={R.classrooms}>{t('Choose class', 'Chọn lớp')}</Go>
						)}
					</Panel>
					{!projects.isError && !!projects.data?.items.length && (
						<Panel title={t('Recent quizzes', 'Đề vừa soạn')} icon={BookOpen}>
							{projects.data.items.slice(0, 3).map((q) => (
								<Link
									key={q.id}
									to={R.quizEdit(q.id)}
									className="flex min-w-0 items-center justify-between gap-3 border-b border-border-subtle py-3 last:border-0 hover:text-brand-strong"
								>
									<span className="grid min-w-0 justify-items-start gap-1">
										<QuizStatusBadge status={q.status} />
										<span className="max-w-full truncate font-semibold">
											{q.title}
										</span>
									</span>
									<span className="shrink-0 rounded-control border border-border-control px-3 py-2 text-sm font-semibold text-brand-strong">
										{t('Edit', 'Sửa')} →
									</span>
								</Link>
							))}
						</Panel>
					)}
					<Panel title={M.teaching} icon={UsersRound}>
						<QueryState query={rooms} />
						{!rooms.isError &&
							rooms.data?.slice(0, 3).map((r) => (
								<div className={row} key={r.id}>
									<div>
										{r.quizTitle}
										<p className="text-text-secondary">
											{M.joined(r.participantCount)}
										</p>
									</div>
									<Go to={R.sessionHost(r.id)}>
										{r.status === 'Waiting' ? M.open : M.resume}
									</Go>
								</div>
							))}
						<Go to={R.hostPicker}>
							{t('Select quiz to host', 'Chọn đề để tạo phòng')}
						</Go>
					</Panel>
				</div>
			</div>
			{!admin && (
				<div className={triples}>
					{(
						[
							[
								SquarePen,
								t('Compose in Studio', 'Biên soạn trong Studio'),
								t(
									'Six question types, including matching and ordering.',
									'6 dạng câu hỏi, gồm ghép cặp và sắp xếp.',
								),
								R.quizCreate,
								t('New quiz', 'Tạo đề thi mới'),
							],
							[
								BookOpen,
								t('Question bank', 'Ngân hàng câu hỏi'),
								t(
									'Find and reuse saved questions.',
									'Tìm và dùng lại câu hỏi đã lưu.',
								),
								R.questionBank,
								t('Browse questions', 'Xem ngân hàng'),
							],
							[
								ClipboardList,
								t('Quick assignment', 'Giao bài nhanh'),
								t(
									'Choose a class and a published quiz.',
									'Chọn lớp và đề đã xuất bản để giao bài.',
								),
								current ? R.classAssignments(current.id) : R.classrooms,
								current
									? t('Assignments · ', 'Giao bài · ') + current.name
									: t('Choose class', 'Chọn lớp'),
							],
						] as const
					).map(([Icon, title, description, path, label]) => (
						<Panel title={title} key={title} icon={Icon}>
							<p className="text-text-secondary">{description}</p>
							{path === R.questionBank && !bank.isError && bank.data && (
								<p className="font-semibold">
									{bank.data.totalCount} {t('questions', 'câu hỏi')}
								</p>
							)}
							{path === R.quizCreate && !projects.isError && draft && (
								<Link
									className="truncate rounded-lg border bg-surface-muted px-3 py-2 font-medium hover:underline"
									to={R.quizEdit(draft.id)}
								>
									{t('Resume', 'Tiếp tục')} · {draft.title}
								</Link>
							)}
							<Go to={path}>{label}</Go>
						</Panel>
					))}
				</div>
			)}
		</>
	);
}
function ClassWork({ items }: { items: Assignment[] }) {
	return (
		<div>
			{items.map((a) => (
				<div
					className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle py-3 wrap-anywhere"
					key={a.id}
				>
					<div>
						<h3 className="font-semibold">{a.title}</h3>
						{a.quizTitle !== a.title && <p className="my-1">{a.quizTitle}</p>}
						<p className="text-text-secondary">
							{a.submissionCount} {t('submissions', 'bài nộp')} ·{' '}
							{a.status === 'Closed'
								? t('Closed', 'Đã đóng')
								: a.dueAt
									? M.due(formatDateTime(a.dueAt))
									: t('No deadline', 'Không có hạn nộp')}
						</p>
					</div>
					<div className="ms-auto flex justify-end">
						<Go to={R.assignment(a.id)}>{t('Review submissions', 'Xem bài nộp')}</Go>
					</div>
				</div>
			))}
			{items.length === 0 && <p>{t('No assignments yet.', 'Lớp chưa có bài tập.')}</p>}
		</div>
	);
}

function RecentWork() {
	const query = useManagedSubmissions({ page: 1, pageSize: 5, status: 'Submitted' });
	const data = query.isFetchedAfterMount && !query.isError ? query.data : undefined;
	return (
		<Panel title={t('On-time submissions', 'Bài nộp đúng hạn')} icon={ClipboardList}>
			<QueryState query={query} />
			{data?.items.map((r) => (
				<Link
					key={r.assignmentId + '-' + r.studentId}
					className="flex items-center justify-between gap-3 border-b py-3 hover:text-brand-strong"
					to={R.submission(r.assignmentId, r.studentId)}
				>
					<div className="min-w-0 wrap-anywhere">
						<strong>{r.displayName || r.userName}</strong>
						<p className="type-small text-text-secondary">{r.title}</p>
					</div>
					<strong className="shrink-0 font-mono tabular-nums text-success-foreground">
						{r.bestScore === null
							? '—'
							: formatPoints(r.bestScore) +
								(r.maxScore === null ? '' : ' / ' + formatPoints(r.maxScore))}
					</strong>
				</Link>
			))}
			{data && !data.items.length && <p>{t('No submitted work yet', 'Chưa có bài nộp')}</p>}
			<Go to={R.submissions}>{t('View all', 'Xem tất cả')}</Go>
		</Panel>
	);
}
