import { APP_ROUTES } from '@/config/app-routes';
import { EmptyState } from '@/shared/ui/empty-state';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { SearchBox } from '@/shared/ui/search-box';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { resultColumns } from '../configurations/admin-table-columns.const';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { RowActions } from '@/shared/ui/row-actions';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { RefreshCw } from '@/shared/icons';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { PageHeader } from '@/shared/ui/page-header';
import { ADMIN_MESSAGES as M } from '../configurations/messages.const';
import { resultFilter } from '../models/admin';
import { useAllResults } from '../hooks/quizzes.queries';
import { AdminTable } from '../views/admin-table.view';

export default function AdminResultsContainer() {
	const [params, set] = useSearchParams();
	const navigate = useNavigate();
	const filter = resultFilter(params);
	const { page } = filter;
	const q = useAllResults(filter);
	const detailUrl = (id: number) =>
		APP_ROUTES.adminResult(id) +
		'?' +
		new URLSearchParams({ ...Object.fromEntries(params), page: String(page) });
	function change(key: string, value: string) {
		const next = new URLSearchParams(params);
		if (value) next.set(key, value);
		else next.delete(key);
		if (key !== 'page') next.delete('page');
		set(next, { replace: key === 'search' });
	}

	const fields = [
		{
			key: 'source',
			label: M.source,
			value: filter.source ?? '',
			options: { '': M.any, ...M.sources },
		},
		{
			key: 'sort',
			label: M.sort,
			value:
				filter.sortBy === 'score'
					? filter.isDescending
						? 'highest'
						: 'lowest'
					: filter.isDescending
						? 'newest'
						: 'oldest',
			options: M.resultSort,
		},
	];
	return (
		<div className="page-data space-y-5">
			<PageHeader
				compactActions
				title={M.results}
				actions={
					<RowActions
						ariaLabel={UI_MESSAGES.common.actionsFor(M.results)}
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
			<div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
				<SearchBox
					ariaLabel={M.searchResults}
					placeholder={M.searchResults}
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
			) : !q.data.totalCount && (filter.search || filter.source) ? (
				<EmptyState
					variant="no-results"
					title={M.noMatchingResults}
					onClearFilters={() => set({})}
				/>
			) : (
				<AdminTable
					label={M.results}
					rows={q.data.items}
					columns={resultColumns(detailUrl)}
					onRowClick={(row) => navigate(detailUrl(row.id))}
					page={page}
					total={q.data.totalCount}
					onPage={(p) => change('page', String(p))}
					empty={M.noResults}
				/>
			)}
		</div>
	);
}
