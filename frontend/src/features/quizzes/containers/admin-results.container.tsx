import { useSearchParams } from 'react-router-dom';
import { resultColumns } from '../configurations/admin-table-columns.const';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { RowActions } from '@/shared/ui/row-actions';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { RefreshCw } from '@/shared/icons';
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
		<div className="page-data space-y-5">
			<PageHeader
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
					rows={q.data.items}
					columns={resultColumns(page)}
					page={page}
					total={q.data.totalCount}
					onPage={(p) => set({ page: String(p) })}
					empty={M.noResults}
				/>
			)}
		</div>
	);
}
