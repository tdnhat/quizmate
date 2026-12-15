import { useListParams } from '@/shared/hooks/use-list-params';
import { APP_ROUTES as R } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { PageHeader } from '@/shared/ui/page-header';
import { Pagination } from '@/shared/ui/pagination';
import { ListToolbar } from '@/shared/ui/list-toolbar';
import { Skeleton } from '@/shared/ui/skeleton';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import { useArcadeHistory, useArcadeTopics } from '../hooks/arcade.queries';
import { HistoryList } from '../views/practice-history.view';

const PAGE_SIZE = 20;

export default function ArcadeHistoryContainer() {
	const { params, change, clear } = useListParams();
	const topicId = parseEntityId(params.get('topic') ?? undefined);
	const page = parseEntityId(params.get('page') ?? undefined) ?? 1;
	const topics = useArcadeTopics();
	const history = useArcadeHistory(topicId, page, PAGE_SIZE);

	const names = new Map(topics.data?.map((t) => [t.id, t.name]));
	const topicName = (id: number) => names.get(id) ?? M.unknownTopic;

	return (
		<div className="page-reading space-y-6">
			<PageHeader
				title={M.history}
				subtitle={M.historySubtitle}
				breadcrumbs={[{ label: M.title, to: R.arcade }, { label: M.history }]}
			/>
			{topics.isError ? (
				<LoadError mode="inline" onRetry={() => void topics.refetch()} />
			) : (
				<ListToolbar
					fields={[{
						key: 'topic',
						label: M.topicFilter,
						value: String(topicId ?? ''),
						options: { '': M.allTopics, ...Object.fromEntries(names) },
					}]}
					onChange={change}
					onClear={() => clear(['topic'])}
				/>
			)}
			{history.isError ? (
				<LoadError
					mode="inline"
					message={getApiErrorMessage(history.error)}
					onRetry={() => void history.refetch()}
				/>
			) : !history.data ? (
				<Skeleton className="h-64" />
			) : history.data.items.length ? (
				<>
					<HistoryList entries={history.data.items} topicName={topicName} />
					<Pagination
						page={page}
						pageSize={PAGE_SIZE}
						totalCount={history.data.totalCount}
						onPageChange={(next) => {
							change('page', String(next));
							window.scrollTo(0, 0);
						}}
					/>
				</>
			) : topicId || page > 1 ? (
				<EmptyState
					variant="no-results"
					title={M.historyFilteredEmpty}
					onClearFilters={() => clear(['topic'])}
				/>
			) : (
				<EmptyState
					variant="none-yet"
					title={M.historyEmpty}
					description={M.historyEmptyDescription}
					action={{ label: M.browse, to: R.arcade }}
				/>
			)}
		</div>
	);
}
