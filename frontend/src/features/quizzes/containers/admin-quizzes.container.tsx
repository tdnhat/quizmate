import { Link, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { formatDate } from '@/lib/format';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { Button } from '@/shared/ui/button';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { PageHeader } from '@/shared/ui/page-header';
import { SearchBox } from '@/shared/ui/search-box';
import { ADMIN_MESSAGES as M } from '../configurations/messages.const';
import { managementFilter } from '../models/admin';
import { useManagedQuizzes } from '../hooks/quizzes.queries';
import { AdminTable } from '../views/admin-table.view';

export default function AdminQuizzesContainer() {
	const [params, set] = useSearchParams();
	const filter = managementFilter(params);
	const q = useManagedQuizzes(filter);
	function change(key: string, value: string) {
		const next = new URLSearchParams(params);
		if (value) next.set(key, value);
		else next.delete(key);
		if (key !== 'page') next.delete('page');
		set(next, { replace: key === 'search' });
	}
	const fields = [
		{
			key: 'status',
			label: M.status,
			value: filter.status ?? '',
			options: { '': M.any, ...M.statuses },
		},
		{
			key: 'visibility',
			label: M.visibility,
			value: filter.isPublic === undefined ? '' : filter.isPublic ? 'public' : 'private',
			options: { '': M.any, public: M.public, private: M.private },
		},
		{ key: 'sort', label: M.sort, value: filter.sortBy, options: M.sortOptions },
	];
	return (
		<div className="container mx-auto max-w-6xl space-y-5 p-4">
			<PageHeader
				title={M.quizzes}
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
			<div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
				<SearchBox
					ariaLabel={M.search}
					placeholder={M.search}
					value={params.get('search') ?? ''}
					onChange={(v) => change('search', v)}
					width="100%"
				/>
				{fields.map((f) => (
					<label key={f.key} className="space-y-1 text-sm">
						{f.label}
						<select
							className="block w-full rounded-md border border-border-default bg-surface p-2"
							value={f.value}
							onChange={(e) => change(f.key, e.target.value)}
						>
							{Object.entries(f.options).map(([value, text]) => (
								<option key={value} value={value}>
									{text}
								</option>
							))}
						</select>
					</label>
				))}
			</div>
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
					label={M.quizzes}
					headers={[
						M.quiz,
						M.owner,
						M.subject,
						M.status,
						M.visibility,
						M.questions,
						M.created,
					]}
					page={q.data.page}
					total={q.data.totalCount}
					onPage={(p) => change('page', String(p))}
					empty={M.noQuizzes}
				>
					{q.data.items.map((item) => (
						<tr key={item.id}>
							<th scope="row" className="min-w-48 break-words">
								<Link className="underline" to={APP_ROUTES.quizEdit(item.id)}>
									{item.title || '#' + item.id}
								</Link>
							</th>
							<td>
								{item.owner.displayName || item.owner.userName || item.owner.id}
							</td>
							<td>{item.subjectName}</td>
							<td>{item.status}</td>
							<td>{item.isPublic ? M.public : M.private}</td>
							<td>{item.questionCount}</td>
							<td>{formatDate(item.createdAt)}</td>
						</tr>
					))}
				</AdminTable>
			)}
		</div>
	);
}
