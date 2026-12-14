import { useLayoutEffect, useRef } from 'react';
import { useListParams } from '@/shared/hooks/use-list-params';
import { ListToolbar, type ListField } from '@/shared/ui/list-toolbar';
import { APP_ROUTES } from '@/config/app-routes';
import { EmptyState } from '@/shared/ui/empty-state';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { resultColumns } from '../configurations/admin-table-columns.const';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { PageHeader } from '@/shared/ui/page-header';
import { ADMIN_MESSAGES as M } from '../configurations/messages.const';
import { resultFilter } from '../models/admin';
import { DetailDrawer } from '@/shared/ui/detail-drawer';
import { QuizResultsContainer } from './quiz-results.container';
import { useAdjacentResult, useAllResults } from '../hooks/quizzes.queries';
import { AdminTable } from '../views/admin-table.view';

export default function AdminResultsContainer() {
	const { resultId } = useParams();
	const location = useLocation();
	if (resultId && !location.state?.resultDrawer) return <QuizResultsContainer admin />;
	return <ResultsList resultId={resultId} />;
}

function ResultsList({ resultId }: { resultId?: string }) {
	const { params, change, clear } = useListParams();
	const navigate = useNavigate();
	const filter = resultFilter(params);
	const { page } = filter;
	const q = useAllResults(filter);
	const detailUrl = (id: number, targetPage = page) =>
		APP_ROUTES.adminResult(id) +
		'?' +
		new URLSearchParams({ ...Object.fromEntries(params), page: String(targetPage) });
	const adjacent = useAdjacentResult();
	const rows = q.data?.items ?? [];
	const index = rows.findIndex((row) => String(row.id) === resultId);
	const offset = (page - 1) * filter.pageSize + index;
	const state = { resultDrawer: true };
	const lastAttempt = useRef(resultId);
	useLayoutEffect(() => {
		if (resultId) {
			lastAttempt.current = resultId;
			return;
		}
		if (!lastAttempt.current || !q.data) return;
		const link = document.getElementById('attempt-' + lastAttempt.current);
		lastAttempt.current = undefined;
		const frame = requestAnimationFrame(() => link?.focus());
		return () => cancelAnimationFrame(frame);
	}, [resultId, q.data]);

	const pendingMove = useRef(0);
	useLayoutEffect(() => {
		// Ignore a late page response after Back, Close or another route change.
		return () => { pendingMove.current++; };
	}, [resultId, page]);

	function move(direction: 1 | -1) {
		const row = rows[index + direction];
		if (row) {
			navigate(detailUrl(row.id), { replace: true, state });
			return;
		}
		const target = page + direction;
		const request = ++pendingMove.current;
		adjacent.mutate({ ...filter, page: target }, {
			onSuccess: ({ items }) => {
				if (request !== pendingMove.current) return;
				const item = items[direction === 1 ? 0 : items.length - 1];
				if (item) navigate(detailUrl(item.id, target), { replace: true, state });
			},
		});
	}
	const canMove = index >= 0 && !adjacent.isPending;
	const fields: ListField[] = [
		{
			key: 'source',
			label: M.source,
			value: filter.source ?? '',
			options: { '': M.any, ...M.sources },
		},
		{
			key: 'result',
			label: M.result,
			value: filter.isPassed === undefined ? '' : filter.isPassed ? 'passed' : 'failed',
			options: { '': M.any, passed: M.passed, failed: M.failed },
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
	const clearFilters = () => clear(['search', 'source', 'result']);
	return (
		<div className="page-data space-y-4">
			<PageHeader title={M.results} />
			<ListToolbar
				searchLabel={M.searchResults}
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
			) : !q.data.totalCount && (filter.search || filter.source || filter.isPassed !== undefined) ? (
				<EmptyState
					variant="no-results"
					title={M.noMatchingResults}
					onClearFilters={clearFilters}
				/>
			) : (
				<AdminTable
					label={M.results}
					rows={q.data.items}
					columns={resultColumns(detailUrl)}
					onRowClick={(row) => navigate(detailUrl(row.id), { state })}
					page={page}
					total={q.data.totalCount}
					pageSize={q.data.pageSize}
					onPageSize={(size) => change('pageSize', String(size))}
					onPage={(p) => change('page', String(p))}
					empty={M.noResults}
				/>
			)}
			{resultId && (
				<DetailDrawer
					title={M.attempt + ' #' + resultId}
					fullPage={APP_ROUTES.adminResult(Number(resultId)) + '?' + params}
					onClose={() => navigate(APP_ROUTES.adminResults + '?' + params, { replace: true })}
					onPrevious={canMove && offset > 0 ? () => move(-1) : undefined}
					onNext={canMove && offset + 1 < (q.data?.totalCount ?? 0) ? () => move(1) : undefined}
				>
					{index >= 0 && <p className="mb-2 text-sm">{rows[index].studentDisplayName}</p>}
					<QuizResultsContainer admin embedded />
				</DetailDrawer>
			)}
		</div>
	);
}
