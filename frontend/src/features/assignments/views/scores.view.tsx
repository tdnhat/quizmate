import { EmptyState } from '@/shared/ui/empty-state';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { formatDateTime, formatPoints } from '@/lib/format';
import { ASSIGNMENT_MESSAGES as M } from '../configurations/messages.const';
import type { Cell, Gradebook, Submission } from '../models/assignments';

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
		<div className="overflow-x-auto">
			<table className={table} aria-label={M.submissions}>
				<thead>
					<tr>
						{[M.student, M.state, M.attempts, M.best, M.last].map((label) => (
							<th scope="col" key={label}>
								{label}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map((r) => (
						<tr key={r.studentId}>
							<th scope="row">{r.displayName || r.userName}</th>
							<td>{M.statuses[r.submissionStatus]}</td>
							<td>{r.attemptCount}</td>
							<td>{score(r)}</td>
							<td>{r.lastSubmittedAt ? formatDateTime(r.lastSubmittedAt) : '—'}</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
export function GradebookView({ book }: { book: Gradebook }) {
	if (!book.students.length || !book.assignments.length)
		return <EmptyState variant="none-yet" title={M.emptyBook} description={M.bookHint} />;
	return (
		<div className="overflow-x-auto">
			<table className={table} aria-label={M.book}>
				<thead>
					<tr>
						<th scope="col">{M.student}</th>
						{book.assignments.map((a) => (
							<th className="min-w-40" scope="col" key={a.assignmentId}>
								<Link
									className="underline"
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
