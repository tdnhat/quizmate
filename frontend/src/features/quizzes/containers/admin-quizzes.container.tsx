import { useStudioReturn } from '@/shared/hooks/use-studio-return';
import { EmptyState } from '@/shared/ui/empty-state';
import { useListParams } from '@/shared/hooks/use-list-params';
import { ListToolbar, type ListField } from '@/shared/ui/list-toolbar';
import { quizColumns } from '../configurations/admin-table-columns.const';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { PageHeader } from '@/shared/ui/page-header';
import { ADMIN_MESSAGES as M } from '../configurations/messages.const';
import { managementFilter } from '../mappers/admin-list.mapper';
import { useManagedQuizzes } from '../hooks/quizzes.queries';
import { AdminTable } from '../views/admin-table.view';

export default function AdminQuizzesContainer() {
	const { params, change, clear } = useListParams();
	const filter = managementFilter(params);
	const q = useManagedQuizzes(filter);
	const { remember, sourceKey } = useStudioReturn(q.data, q.isFetching || q.isPlaceholderData);
	const fields: ListField[] = [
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
		{ key: 'sort', label: M.sort, value: filter.sortBy ?? 'createdAt', options: M.sortOptions },
	];
	const clearFilters = () => clear(['search', 'status', 'visibility']);
	return (
		<div className="page-data space-y-4">
			<PageHeader title={M.quizzes} />
			<ListToolbar
				searchLabel={M.search}
				search={params.get('search') ?? ''}
				fields={fields}
				onChange={change}
				onClear={clearFilters}
			/>
			{q.isError ? (
				<LoadError
					mode="inline"
					message={getApiErrorMessage(q.error)}
					onRetry={() => void q.refetch()}
				/>
			) : !q.data ? (
				<Skeleton className="h-48" />
			) : !q.data.totalCount && (filter.search || filter.status || filter.isPublic !== undefined) ? (
				<EmptyState variant="no-results" title={M.noMatchingQuizzes} onClearFilters={clearFilters} />
			) : (
				<AdminTable
					label={M.quizzes}
					rows={q.data.items}
					columns={quizColumns(params.toString(), sourceKey, remember)}
					page={q.data.page}
					total={q.data.totalCount}
					pageSize={q.data.pageSize}
					onPageSize={(size) => change('pageSize', String(size))}
					onPage={(p) => change('page', String(p))}
					empty={M.noQuizzes}
				/>
			)}
		</div>
	);
}
