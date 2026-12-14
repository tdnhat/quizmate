import { useSearchParams } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { parseEntityId } from '@/lib/entity-id';
import { getApiErrorMessage } from '@/shared/api/api-error';
import { EmptyState } from '@/shared/ui/empty-state';
import { LoadError } from '@/shared/ui/load-error';
import { PageHeader } from '@/shared/ui/page-header';
import { Pagination } from '@/shared/ui/pagination';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { Skeleton } from '@/shared/ui/skeleton';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import { useArcadeHistory, useArcadeTopics } from '../hooks/arcade.queries';
import { HistoryList } from '../views/practice-history.view';

const PAGE_SIZE = 20;

export default function ArcadeHistoryContainer() {
	const [params, setParams] = useSearchParams();
	const topicId = parseEntityId(params.get('topic') ?? undefined);
	const page = parseEntityId(params.get('page') ?? undefined) ?? 1;
	const topics = useArcadeTopics();
	const history = useArcadeHistory(topicId, page, PAGE_SIZE);

	const update = (next: { topic?: number; page?: number }) => {
		const search = new URLSearchParams();
		if (next.topic) search.set('topic', String(next.topic));
		if (next.page && next.page > 1) search.set('page', String(next.page));
		setParams(search);
		window.scrollTo(0, 0);
	};
	const names = new Map(topics.data?.map((t) => [t.id, t.name]));
	const topicName = (id: number) => names.get(id) ?? M.unknownTopic;

	return (
		<div className="page-reading space-y-6">
			<PageHeader
				title={M.history}
				subtitle={M.historySubtitle}
				breadcrumbs={[{ label: M.title, to: R.arcade }, { label: M.history }]}
			/>
			<SelectField
				aria-label={M.topicFilter}
				className="min-h-11 sm:w-72"
				value={topicId ?? ''}
				onChange={(value) => update({ topic: Number(value) || undefined })}
			>
				<SelectOption value="">{M.allTopics}</SelectOption>
				{topics.data?.map((t) => (
					<SelectOption key={t.id} value={t.id}>
						{t.name}
					</SelectOption>
				))}
			</SelectField>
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
						onPageChange={(next) => update({ topic: topicId, page: next })}
					/>
				</>
			) : topicId ? (
				<EmptyState
					variant="no-results"
					title={M.historyFilteredEmpty}
					onClearFilters={() => update({})}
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
