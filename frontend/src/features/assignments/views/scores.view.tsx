import { DataTable } from '@/shared/ui/data-table';
import { EmptyState } from '@/shared/ui/empty-state';
import { Link } from 'react-router-dom';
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
const table =
	'w-full text-left text-sm [&_th]:p-3 [&_td]:p-3 [&_tr]:border-b [&_tr]:border-border-default';
export function SubmissionsView({ rows }: { rows: Submission[] }) {
	if (!rows.length)
		return <EmptyState variant="none-yet" title={M.emptySubmissions} layout="inline" />;
	return (
		<section aria-label={M.submissions}>
			<DataTable<Submission>
				cardsBelow="lg"
				rows={rows}
				getRowId={(r) => r.studentId}
				columns={[
					{
						key: 'studentId',
						header: M.student,
						cardRole: 'title',
						cell: (r) => r.displayName || r.userName,
					},
					{
						key: 'submissionStatus',
						header: M.state,
						cardRole: 'status',
						cell: (r) => M.statuses[r.submissionStatus],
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
	return (
		<div
			role="region"
			aria-label={M.book}
			tabIndex={0}
			className="max-w-full overflow-x-auto scroll-px-3 rounded-lg border border-border-default"
		>
			<table className={table} aria-label={M.book}>
				<thead>
					<tr>
						<th scope="col" className="min-w-32">
							{M.student}
						</th>
						{book.assignments.map((a) => (
							<th className="min-w-40" scope="col" key={a.assignmentId}>
								<Link
									className="inline-flex min-h-11 items-center underline"
									to={APP_ROUTES.assignment(a.assignmentId)}
								>
									{a.title}
								</Link>
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{book.students.map((s) => {
						const cells = new Map(s.cells.map((c) => [c.assignmentId, c]));
						return (
							<tr key={s.studentId}>
								<th scope="row">{s.displayName || s.userName}</th>
								{book.assignments.map((a) => {
									const c = cells.get(a.assignmentId);
									return (
										<td key={a.assignmentId}>
											{c ? (
												<>
													{M.statuses[c.submissionStatus]}
													{c.attemptCount > 0 && (
														<div>
															{score(c)} · {M.attempts}{' '}
															{c.attemptCount}
														</div>
													)}
												</>
											) : (
												'—'
											)}
										</td>
									);
								})}
							</tr>
						);
					})}
				</tbody>
			</table>
		</div>
	);
}
