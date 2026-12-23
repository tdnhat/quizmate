import { localize as t } from '@/lib/language';
import { AdminPageHeader } from '@/shared/ui/admin-page-header';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { SearchBox } from '@/shared/ui/search-box';
import { useLayoutEffect, useRef } from 'react';
import { useListParams } from '@/shared/hooks/use-list-params';
import type { ListField } from '@/shared/ui/list-toolbar';
import { APP_ROUTES } from '@/config/app-routes';
import { EmptyState } from '@/shared/ui/empty-state';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { ADMIN_MESSAGES as M } from '../configurations/messages.const';
import { resultFilter } from '../mappers/admin-list.mapper';
import { DetailDrawer } from '@/shared/ui/detail-drawer';
import { QuizResultsContainer } from './quiz-results.container';
import { useAdjacentResult, useAllResults } from '../hooks/quizzes.queries';
import { ResultListView } from '../views/result-list.view';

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

	const pendingMove = useRef<symbol | null>(null);
	useLayoutEffect(() => {
		// Ignore a late page response after Back, Close or another route change.
		return () => {
			pendingMove.current = null;
		};
	}, [resultId, page]);

	function move(direction: 1 | -1) {
		const row = rows[index + direction];
		if (row) {
			navigate(detailUrl(row.id), { replace: true, state });
			return;
		}
		const target = page + direction;
		const request = Symbol();
		pendingMove.current = request;
		adjacent.mutate(
			{ ...filter, page: target },
			{
				onSuccess: ({ items }) => {
					if (request !== pendingMove.current) return;
					const item = items[direction === 1 ? 0 : items.length - 1];
					if (item) navigate(detailUrl(item.id, target), { replace: true, state });
				},
			},
		);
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
	];
	const clearFilters = () => clear(['search', 'source', 'result']);
	return (
		<>
			<AdminPageHeader
				actions={
					<span className="hidden sm:inline text-xs text-text-secondary">
						<span className="lg:hidden">Source · IsPassed</span>
						<span className="max-lg:hidden">
							GET /api/results (ListAllResultsRequest)
						</span>
					</span>
				}
			>
				<span className="lg:hidden">{t('Manage results', 'Quản trị kết quả')}</span>
				<span className="max-lg:hidden">
					{t('System results', 'Quản trị kết quả toàn hệ thống')}
				</span>
			</AdminPageHeader>
			<div className="mx-auto max-w-[1216px] space-y-5">
				<section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
					<div className="col-span-2 hidden lg:block">
						<SearchBox
							ariaLabel={M.searchResults}
							placeholder={M.searchResults}
							value={params.get('search') ?? ''}
							onChange={(value) => change('search', value)}
						/>
					</div>
					{fields.map((field) => {
						const source = field.key === 'source';
						const label = source ? 'Source' : 'IsPassed';
						return (
							<SelectField
								key={field.key}
								aria-label={label}
								value={field.value}
								onChange={(value) => change(field.key, value)}
							>
								{Object.entries(field.options).map(([value, text]) => (
									<SelectOption key={value} value={value}>
										{value ? (source ? value : text) : label + ': ' + M.any}
									</SelectOption>
								))}
							</SelectField>
						);
					})}
				</section>
				{q.isError ? (
					<LoadError
						mode="inline"
						message={getApiErrorMessage(q.error)}
						onRetry={() => void q.refetch()}
					/>
				) : !q.data ? (
					<Skeleton className="h-48" />
				) : !q.data.totalCount &&
				  (filter.search || filter.source || filter.isPassed !== undefined) ? (
					<EmptyState
						variant="no-results"
						title={M.noMatchingResults}
						onClearFilters={clearFilters}
					/>
				) : (
					<ResultListView
						key={JSON.stringify(filter)}
						data={q.data}
						detailUrl={detailUrl}
						onOpen={(id) => navigate(detailUrl(id))}
						onPageSize={(size) => change('pageSize', String(size))}
						onPage={(p) => change('page', String(p))}
					/>
				)}
				{resultId && (
					<DetailDrawer
						title={M.attempt + ' #' + resultId}
						fullPage={APP_ROUTES.adminResult(Number(resultId)) + '?' + params}
						onClose={() =>
							navigate(APP_ROUTES.adminResults + '?' + params, { replace: true })
						}
						onPrevious={canMove && offset > 0 ? () => move(-1) : undefined}
						onNext={
							canMove && offset + 1 < (q.data?.totalCount ?? 0)
								? () => move(1)
								: undefined
						}
					>
						{index >= 0 && (
							<p className="mb-2 text-sm">{rows[index].studentDisplayName}</p>
						)}
						<QuizResultsContainer admin embedded />
					</DetailDrawer>
				)}
			</div>
		</>
	);
}
