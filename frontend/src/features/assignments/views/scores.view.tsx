import { SubmissionStatus } from './assignment-status.view';
import { DataTable } from '@/shared/ui/data-table';
import { EmptyState } from '@/shared/ui/empty-state';
import { Link, useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { formatDateTime, formatPoints } from '@/lib/format';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import type { Cell, Gradebook, Submission } from '../models/response/assignment.response';

function score(cell: Cell) {
	return cell.bestScore === null
		? '—'
		: formatPoints(cell.bestScore) +
				(cell.maxScore === null ? '' : ' / ' + formatPoints(cell.maxScore));
}
export function SubmissionSummary({ row }: { row: Submission }) {
	const fields = [
		[M.attempts, String(row.attemptCount)],
		[M.best, row.bestScore === null ? '—' : formatPoints(row.bestScore)],
		[M.maximum, row.maxScore === null ? '—' : formatPoints(row.maxScore)],
		[M.last, row.lastSubmittedAt ? formatDateTime(row.lastSubmittedAt) : '—'],
	];
	return (
		<div className="min-w-0 space-y-4 wrap-anywhere">
			<p className="text-text-secondary">@{row.userName}</p>
			<dl className="divide-y divide-border-default">
				<div className="flex flex-wrap justify-between gap-2 py-3">
					<dt className="text-text-secondary">{M.state}</dt>
					<dd><SubmissionStatus status={row.submissionStatus} /></dd>
				</div>
				{fields.map(([label, value]) => (
					<div className="flex flex-wrap justify-between gap-2 py-3" key={label}>
						<dt className="text-text-secondary">{label}</dt>
						<dd className="font-medium tabular-nums">{value}</dd>
					</div>
				))}
			</dl>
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
	const state = (row: Submission) => ({ submissionOrigin: row.studentId });
	if (!rows.length)
		return (
			<EmptyState
				variant="none-yet"
				title={emptyMessage ?? M.emptySubmissions}
				layout="inline"
			/>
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
								className="inline-flex min-h-11 items-center wrap-anywhere text-brand underline"
							>
								{r.displayName || r.userName}
							</Link>
						),
					},
					{
						key: 'submissionStatus',
						header: M.state,
						cardRole: 'status',
						cell: (r) => <SubmissionStatus status={r.submissionStatus} />,
					},
					{ key: 'attemptCount', header: M.attempts },
					{ key: 'bestScore', header: M.best, cell: score },
					{
						key: 'lastSubmittedAt',
						header: M.last,
						cell: (r) =>
							r.lastSubmittedAt ? formatDateTime(r.lastSubmittedAt) : '\u2014',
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
									<div>{score(cell)} · {M.attempts} {cell.attemptCount}</div>
								)}
							</>
						);
					},
				})),
			]}
		/>
	);
}
