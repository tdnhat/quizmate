import { subjectLabel } from '@/features/curriculum';
import { questionLabel } from '@/shared/question-labels';
import { EmptyState } from '@/shared/ui/empty-state';
import { LIST_PAGE_SIZES } from '@/shared/api/list-paging';
import { QUESTION_TYPES } from '@/shared/types/enums';
import { Button } from '@/shared/ui/button';
import { useState, type ReactNode } from 'react';
import { SubjectPickerContainer } from '@/features/curriculum';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { ListToolbar } from '@/shared/ui/list-toolbar';
import { Pagination } from '@/shared/ui/pagination';
import { Checkbox } from '@/shared/ui/checkbox';
import { M } from '../configurations/messages.const';
import { useItems } from '../hooks/question-bank.queries';
import type { Filters, Item } from '../models/question-bank';
import { ScopeField } from '../views/filters.view';
import { bankSearch, levels } from '../utils/list-filter.utility';

type Props = { open: (id: number) => void } & (
	| { detail?: (rows: Item[], total: number) => ReactNode; filter: Filters; onChange: (next: Filters, replace: boolean) => void; subjectId?: undefined; selected?: undefined }
	| { subjectId: number; selected: number[] }
);

function options(values: readonly string[]) {
	return {
		'': M.any,
		...Object.fromEntries(values.map((v, i) => [i, questionLabel(v)])),
	};
}

export function BankList(props: Props) {
	const { subjectId, selected, open } = props;
	const [pickerKey, resetPicker] = useState(0);
	const [importFilter, setImportFilter] = useState<Filters>({
		scope: 'all', subjectId, page: 1, pageSize: 20,
	});
	const filter = 'filter' in props ? props.filter : importFilter;
	function set(next: Filters, replace = false) {
		if ('onChange' in props) props.onChange(next, replace);
		else setImportFilter(next);
	}
	function update(patch: Partial<Filters>, replace = false) {
		set({ ...filter, ...patch, page: 1 }, replace);
	}
	const q = useItems(filter);
	const filtered = Boolean(
		filter.search || filter.tag || filter.topicId || filter.questionType != null ||
		filter.cognitiveLevel != null || (filter.subjectId && !subjectId),
	);
	function clearFilters() {
		resetPicker((v) => v + 1);
		set({ scope: filter.scope, subjectId, page: 1, pageSize: filter.pageSize });
	}
	return (
		<div className="space-y-4">
			{'filter' in props && props.detail?.(q.data?.items ?? [], q.data?.totalCount ?? 0)}
			{!subjectId && (
				<details
					className="rounded-lg border border-border-default bg-surface p-4"
				>
					<summary className="min-h-11 cursor-pointer py-2 font-semibold">
						{M.context}
						{filter.subjectId ? ` · ${M.activeFilters(filter.topicId ? 2 : 1)}` : ''}
					</summary>
					<SubjectPickerContainer
						key={pickerKey}
						optional
						idPrefix="bank-list"
						subjectId={filter.subjectId}
						topicId={filter.topicId}
						onSubjectChange={(s) => {
							update({ subjectId: s?.id, topicId: undefined });
						}}
						onTopicChange={(v) => update({ topicId: v ?? undefined })}
					/>
					{!filter.subjectId && (
						<p className="mt-2 text-xs text-text-muted">{M.gradeRequiresSubject}</p>
					)}
				</details>
			)}
			<div className="flex flex-wrap items-end gap-3">
				<ScopeField value={filter.scope} change={(scope) => update({ scope })} />
				<div className="min-w-0 grow basis-80">
					<ListToolbar
						searchLabel={M.search}
						search={[
							filter.search,
							filter.tag &&
								(filter.tag.includes(' ') && filter.search
									? `#"${filter.tag}"`
									: `#${filter.tag}`),
						]
							.filter(Boolean)
							.join(' ')}
						onChange={(key, value) => {
							if (key === 'search') update(bankSearch(value), true);
							else update({ [key]: value === '' ? undefined : Number(value) });
						}}
						onClear={clearFilters}
						fields={[
							{ key: 'questionType', label: M.type, value: String(filter.questionType ?? ''), options: options(QUESTION_TYPES) },
							{ key: 'cognitiveLevel', label: M.level, value: String(filter.cognitiveLevel ?? ''), options: options(levels) },
						]}
					/>
				</div>
			</div>
			{!selected && <h2 className="text-lg font-semibold">{M.list}</h2>}{' '}
			{q.isError ? (
				<LoadError mode="inline" onRetry={() => void q.refetch()} />
			) : !q.data ? (
				<Skeleton className="h-32" />
			) : (
				<>
					{!q.data.totalCount && (filtered ? (
						<EmptyState variant="no-results" title={M.empty} onClearFilters={clearFilters} />
					) : (
						<EmptyState
							variant="none-yet"
							title={subjectId ? M.noSubjectQuestions : filter.scope === 'mine' ? M.noMine : M.noQuestions}
							action={filter.scope === 'all' ? undefined : {
								label: M.browseAll,
								onClick: () => update({ scope: 'all' }),
							}}
						/>
					))}
					<ul className="divide-y divide-border-default">
						{q.data.items.map((item) => {
							const content = (
								<span className="min-w-0 space-y-1">
									<span className="line-clamp-2 break-words font-medium">
										{item.text}
									</span>
									<span className="block text-sm text-text-secondary">
										{[
											subjectLabel(item.subjectName),
											item.topicName,
											questionLabel(item.questionType),
											questionLabel(item.cognitiveLevel),
											item.isPublic ? M.public : M.private,
											item.ownerDisplayName,
										]
											.filter(Boolean)
											.join(' · ')}
									</span>
								</span>
							);
							return (
								<li key={item.id}>
									{selected ? (
										<label className="flex items-center gap-3 py-3">
											<Checkbox
												checked={selected.includes(item.id)}
												onCheckedChange={() => open(item.id)}
												aria-label={item.text}
											/>
											{content}
										</label>
									) : (
										<Button variant="ghost"
											id={'bank-item-' + item.id}
											type="button"
											className="w-full justify-start py-4 text-left hover:underline"
											onClick={() => open(item.id)}
										>
											{content}
										</Button>
									)}
								</li>
							);
						})}
					</ul>
					<Pagination
						page={filter.page}
						compact
						pageSize={filter.pageSize ?? 20}
						pageSizeOptions={LIST_PAGE_SIZES}
						onPageSizeChange={(pageSize) => update({ pageSize })}
						totalCount={q.data.totalCount}
						onPageChange={(page) => set({ ...filter, page })}
					/>
				</>
			)}
		</div>
	);
}
