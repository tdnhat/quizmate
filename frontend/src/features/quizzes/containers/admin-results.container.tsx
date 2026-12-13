import { Link, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { formatDateTime, formatPoints } from '@/lib/format';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { Button } from '@/shared/ui/button';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { PageHeader } from '@/shared/ui/page-header';
import { ADMIN_MESSAGES as M } from '../configurations/messages.const';
import { readPage } from '../models/admin';
import { useAllResults } from '../hooks/quizzes.queries';
import { AdminTable } from '../views/admin-table.view';

export default function AdminResultsContainer() {
	const [params, set] = useSearchParams();
	const page = readPage(params);
	const q = useAllResults(page);
	return (
		<div className="container mx-auto max-w-6xl space-y-5 p-4">
			<PageHeader
				title={M.results}
				actions={
					<Button
						variant="outline"
						disabled={q.isFetching}
						onClick={() => void q.refetch()}
					>
						{M.refresh}
					</Button>
				}
			/>
			{q.isError ? (
				<LoadError
					mode="inline"
					message={getApiErrorMessage(q.error)}
					onRetry={() => void q.refetch()}
				/>
			) : !q.data ? (
				<Skeleton className="h-48" />
			) : (
				<AdminTable
					label={M.results}
					headers={[M.attempt, M.student, M.quiz, M.source, M.score, M.date]}
					page={page}
					total={q.data.totalCount}
					onPage={(p) => set({ page: String(p) })}
					empty={M.noResults}
				>
					{q.data.items.map((item) => (
						<tr key={item.id}>
							<th scope="row">
								<Link
									className="underline"
									to={APP_ROUTES.adminResult(item.id) + '?page=' + page}
								>
									#{item.id}
								</Link>
							</th>
							<td>{item.userId}</td>
							<td className="min-w-48 break-words">{item.title}</td>
							<td>{item.source}</td>
							<td>
								{item.grade
									? formatPoints(item.grade.score) +
										' / ' +
										formatPoints(item.grade.maxScore)
									: M.hidden}
							</td>
							<td>{formatDateTime(item.attemptedAt)}</td>
						</tr>
					))}
				</AdminTable>
			)}
		</div>
	);
}
