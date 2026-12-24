import { useResultById, ResultQuestionReviewView } from '@/features/quizzes';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { localize } from '@/lib/language';
import { SubmissionStatus } from './assignment-status.view';
import { DataTable } from '@/shared/ui/data-table';
import { EmptyState } from '@/shared/ui/empty-state';
import { Link, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { formatDateTime, formatPoints, formatDuration } from '@/lib/format';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import type { Cell, Gradebook, Submission } from '../models/response/assignment.response';

function score(cell: Cell) {
	return cell.bestScore === null
		? '—'
		: formatPoints(cell.bestScore) +
				(cell.maxScore === null ? '' : ' / ' + formatPoints(cell.maxScore));
}
function gradingStatus(row: Submission) {
	if (row.isPassed == null) return <SubmissionStatus status={row.submissionStatus} />;
	return (
		<span
			className={
				row.isPassed
					? 'inline-flex items-center rounded-full bg-success-subtle px-3 py-1 text-xs font-semibold text-success-foreground'
					: 'inline-flex items-center rounded-full bg-danger-subtle px-3 py-1 text-xs font-semibold text-danger-foreground'
			}
		>
			{localize('Automatically graded', 'Tự động chấm')} ·{' '}
			{row.isPassed ? localize('Passed', 'Đạt') : localize('Failed', 'Chưa đạt')}
		</span>
	);
}
function scoreTone(row: Submission) {
	if (row.isPassed === true) return 'text-success-foreground';
	if (row.isPassed === false) return 'text-danger-foreground';
	return 'text-brand-strong';
}
function SubmissionReview({ row, assignmentId }: { row: Submission; assignmentId: number }) {
	const query = useResultById(row.bestResultId ?? undefined);
	const result = query.data;
	if (
		query.isError ||
		(result &&
			(result.userId !== row.studentId ||
				result.assignmentId !== assignmentId ||
				result.id !== row.bestResultId))
	)
		return <LoadError mode="inline" onRetry={() => void query.refetch()} />;
	if (!result || !query.isFetchedAfterMount) return <Skeleton className="h-40" />;
	const byQuestion = new Map(result.resultAnswers.map((answer) => [answer.questionId, answer]));
	return (
		<div className="space-y-5 wrap-anywhere">
			<section className="grid grid-cols-1 items-center gap-2 rounded-container border bg-surface p-4 text-center sm:grid-cols-[1fr_auto] sm:text-left lg:p-6">
				<div className="contents sm:block sm:space-y-1">
					<p
						className={
							row.isPassed === false
								? 'inline-flex w-fit justify-self-center items-center rounded-full bg-danger-subtle px-2.5 py-1 type-caption font-semibold text-danger-foreground'
								: row.isPassed === true
									? 'inline-flex w-fit justify-self-center items-center rounded-full bg-success-subtle px-2.5 py-1 type-caption font-semibold text-success-foreground'
									: 'inline-flex w-fit justify-self-center items-center rounded-full bg-brand-subtle px-2.5 py-1 type-caption font-semibold text-brand-strong'
						}
					>
						{row.isPassed == null ? (
							gradingStatus(row)
						) : (
							<>
								{row.isPassed
									? localize('Passed', 'Đạt')
									: localize('Failed', 'Chưa đạt')}
								{row.bestPassRate != null &&
									' (' + Math.round(row.bestPassRate * 100) + '%)'}
								{' · '}
								{localize('Automatically graded', 'Tự động chấm')}
							</>
						)}
					</p>
					<h2 className="type-h3">
						<span className="lg:hidden">{row.displayName || row.userName}</span>
						<span className="hidden lg:inline">{result.quiz.title}</span>
					</h2>
					<p className="max-sm:order-last font-mono type-small text-text-secondary">
						{localize('Correct', 'Đúng')}: {result.correctAnswersCount} ·{' '}
						{localize('Incorrect', 'Sai')}: {result.incorrectAnswersCount} ·{' '}
						{localize('Blank', 'Bỏ trống')}: {result.unansweredCount}
						<span className="hidden lg:inline">
							{' '}
							· {localize('Time', 'Thời gian')}: {formatDuration(result.timeTaken)}
						</span>
					</p>
				</div>
				<strong
					className={
						'font-mono text-5xl sm:text-right sm:text-3xl lg:text-5xl tabular-nums ' +
						(row.isPassed === false
							? 'text-danger-foreground'
							: 'text-success-foreground')
					}
				>
					<span className="hidden lg:block type-caption text-text-secondary">
						{localize('Automatically graded score', 'Điểm tự động chấm')}
					</span>
					{result.score.toFixed(1)}
					<span className="max-sm:hidden"> / {formatPoints(result.maxScore)}</span>
				</strong>
			</section>
			{result.answersRevealed && !result.scoreOnly && (
				<section className="space-y-3">
					<h2 className="type-h3">
						{localize('Question details (read only)', 'Chi tiết từng câu (chỉ đọc)')}
					</h2>
					{result.quiz.questions.map((question, index) => (
						<ResultQuestionReviewView
							key={question.id}
							index={index}
							question={question}
							resultAnswer={byQuestion.get(question.id)}
							studentName={row.displayName || row.userName}
						/>
					))}
				</section>
			)}
		</div>
	);
}
export function SubmissionSummary({
	row,
	assignmentId,
}: {
	row: Submission;
	assignmentId: number;
}) {
	if (row.bestResultId) return <SubmissionReview row={row} assignmentId={assignmentId} />;
	const fields = [
		[M.attempts, String(row.attemptCount)],

		[M.maximum, row.maxScore === null ? '—' : formatPoints(row.maxScore)],
		[M.last, row.lastSubmittedAt ? formatDateTime(row.lastSubmittedAt) : '—'],
	];
	return (
		<div className="@container min-w-0 wrap-anywhere">
			<div className="grid gap-4 @lg:grid-cols-[minmax(0,1fr)_minmax(0,14rem)]">
				<p className="@lg:col-start-2 @lg:row-start-1 text-center rounded-container p-4 type-h3 wrap-anywhere">
					<span className="block lg:hidden">{row.displayName || row.userName}</span>
					<span className="max-lg:sr-only">@{row.userName}</span>
					<span className="mt-3 block text-sm">{M.best}</span>
					<span className="block text-4xl text-success-foreground tabular-nums">
						{score(row)}
					</span>
				</p>
				<dl className="divide-y divide-border-default @lg:col-start-1 @lg:row-start-1">
					<div className="flex flex-wrap justify-between gap-2 py-3">
						<dt className="text-text-secondary">{M.state}</dt>
						<dd>
							<SubmissionStatus status={row.submissionStatus} />
						</dd>
					</div>
					{fields.map(([label, value]) => (
						<div className="flex flex-wrap justify-between gap-2 py-3" key={label}>
							<dt className="text-text-secondary">{label}</dt>
							<dd className="font-medium tabular-nums">{value}</dd>
						</div>
					))}
				</dl>
			</div>
		</div>
	);
}

type SubmissionListProps = {
	rows: Submission[];
	detailUrl: (studentId: number) => string;
	emptyMessage?: string;
};

export function SubmissionsView({ rows, detailUrl, emptyMessage }: SubmissionListProps) {
	const navigate = useNavigate();
	const tablet = useMediaQuery('(min-width: 40rem) and (max-width: 63.999rem)');
	const compact = useMediaQuery('(max-width: 39.999rem)');
	const state = (row: Submission) =>
		row.bestResultId ? undefined : { submissionOrigin: row.studentId };
	if (!rows.length)
		return (
			<EmptyState
				variant="none-yet"
				title={emptyMessage ?? M.emptySubmissions}
				layout="inline"
			/>
		);
	if (tablet)
		return (
			<ul
				aria-label={M.submissions}
				className="divide-y divide-border-subtle overflow-hidden rounded-container border border-border-control bg-surface"
			>
				{rows.map((row) => (
					<li key={row.studentId} className="flex items-center justify-between gap-3 p-4">
						<div className="min-w-0">
							<strong className="block truncate">
								{row.displayName || row.userName}
							</strong>
							<span className="font-mono text-xs text-text-muted">
								{row.lastSubmittedAt ? formatDateTime(row.lastSubmittedAt) : '—'} ·{' '}
								{localize('Automatically graded', 'Tự động chấm')}
							</span>
						</div>
						<div className="flex shrink-0 items-center gap-3">
							<strong
								className={`font-mono font-semibold tabular-nums ${scoreTone(row)}`}
							>
								{score(row)}
							</strong>
							<Link
								id={'submission-' + row.studentId}
								to={detailUrl(row.studentId)}
								state={state(row)}
								className="inline-flex h-8 items-center rounded-control border border-border-control bg-surface px-3 text-xs font-medium text-text-default hover:bg-surface-subtle"
							>
								{localize('Details', 'Chi tiết')}
							</Link>
						</div>
					</li>
				))}
			</ul>
		);
	if (compact)
		return (
			<ul aria-label={M.submissions} className="grid gap-3">
				{rows.map((row) => (
					<li key={row.studentId}>
						<Link
							id={'submission-' + row.studentId}
							to={detailUrl(row.studentId)}
							state={state(row)}
							className="flex items-center justify-between gap-3 rounded-container border border-border-default bg-surface p-4"
						>
							<span className="min-w-0 wrap-anywhere">
								<strong className="block">{row.displayName || row.userName}</strong>
								<span className="text-sm text-text-secondary">
									{gradingStatus(row)}
								</span>
							</span>
							<strong
								className={`shrink-0 font-mono font-bold tabular-nums ${scoreTone(row)}`}
							>
								{score(row)}
							</strong>
						</Link>
					</li>
				))}
			</ul>
		);
	return (
		<section aria-label={M.submissions}>
			<DataTable<Submission>
				cardsBelow="lg"
				mobileLayout="cards"
				onRowClick={(row) => navigate(detailUrl(row.studentId), { state: state(row) })}
				rows={rows}
				getRowId={(r) => r.studentId}
				columns={[
					{
						key: 'studentId',
						header: M.student,
						cardRole: 'title',
						cell: (r) => (
							<Link
								id={'submission-' + r.studentId}
								to={detailUrl(r.studentId)}
								state={state(r)}
								className="inline-flex min-h-11 items-center wrap-anywhere font-semibold hover:text-brand-strong hover:underline"
							>
								{r.displayName || r.userName}
							</Link>
						),
					},
					{
						key: 'lastSubmittedAt',
						header: localize('Submitted at', 'Thời gian nộp'),
						cell: (r) => (
							<span className="font-mono text-sm tabular-nums text-text-secondary">
								{r.lastSubmittedAt ? formatDateTime(r.lastSubmittedAt) : '\u2014'}
							</span>
						),
					},
					{
						key: 'submissionStatus',
						header: localize('Grading status', 'Trạng thái chấm'),
						cardRole: 'status',
						cell: gradingStatus,
					},
					{
						key: 'bestScore',
						header: localize('Score', 'Điểm'),
						cell: (r) => (
							<strong
								className={`font-mono font-semibold tabular-nums ${scoreTone(r)}`}
							>
								{score(r)}
							</strong>
						),
					},
					{
						key: 'attemptCount',
						header: localize('Action', 'Thao tác'),
						cell: (r) => (
							<div className="flex justify-end">
								<Link
									to={detailUrl(r.studentId)}
									state={state(r)}
									onClick={(e) => e.stopPropagation()}
									className="inline-flex items-center rounded-control border border-border-control bg-surface px-3.5 py-2 text-sm font-medium text-text-default hover:bg-surface-subtle"
								>
									{localize('View details', 'Xem chi tiết')}
								</Link>
							</div>
						),
					},
				]}
			/>
		</section>
	);
}
export function GradebookView({ book }: { book: Gradebook }) {
	if (!book.students.length || !book.assignments.length)
		return <EmptyState variant="none-yet" title={M.emptyBook} description={M.bookHint} />;
	const rows = book.students.map((student) => ({
		...student,
		byAssignment: new Map(student.cells.map((cell) => [cell.assignmentId, cell])),
	}));
	return (
		<DataTable
			caption={M.book}
			mobileLayout="table"
			rows={rows}
			getRowId={(row) => row.studentId}
			columns={[
				{
					key: 'studentId',
					header: <span className="block min-w-32">{M.student}</span>,
					cardRole: 'title',
					cell: (row) => row.displayName || row.userName,
				},
				...book.assignments.map((assignment) => ({
					key: String(assignment.assignmentId),
					header: (
						<Link
							className="inline-flex min-h-11 min-w-40 max-w-80 items-center wrap-anywhere underline"
							to={APP_ROUTES.assignment(assignment.assignmentId)}
						>
							{assignment.title}
						</Link>
					),
					cell: (row: (typeof rows)[number]) => {
						const cell = row.byAssignment.get(assignment.assignmentId);
						if (!cell) return '—';
						return (
							<>
								<SubmissionStatus status={cell.submissionStatus} />
								{cell.attemptCount > 0 && (
									<div>
										{score(cell)} · {M.attempts} {cell.attemptCount}
									</div>
								)}
							</>
						);
					},
				})),
			]}
		/>
	);
}
