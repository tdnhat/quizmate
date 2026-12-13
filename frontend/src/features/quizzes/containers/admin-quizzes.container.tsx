import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { useSearchParams } from 'react-router-dom';
import { quizColumns } from '../configurations/admin-table-columns.const';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { RowActions } from '@/shared/ui/row-actions';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { RefreshCw } from '@/shared/icons';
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
		<div className="page-data space-y-5">
			<PageHeader
				title={M.quizzes}
				actions={
					<RowActions
						ariaLabel={UI_MESSAGES.common.actionsFor(M.quizzes)}
						items={[
							{
								key: 'refresh',
								label: M.refresh,
								icon: RefreshCw,
								disabled: q.isFetching,
								disabledReason: M.refreshing,
								onSelect: () => {
									void q.refetch();
								},
							},
						]}
					/>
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
						<SelectField value={f.value} onChange={(e) => change(f.key, e)}>
							{Object.entries(f.options).map(([value, text]) => (
								<SelectOption key={value} value={value}>
									{text}
								</SelectOption>
							))}
						</SelectField>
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
					rows={q.data.items}
					columns={quizColumns}
					page={q.data.page}
					total={q.data.totalCount}
					onPage={(p) => change('page', String(p))}
					empty={M.noQuizzes}
				/>
			)}
		</div>
	);
}
