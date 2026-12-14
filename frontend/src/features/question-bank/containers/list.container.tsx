import { EmptyState } from '@/shared/ui/empty-state';
import { useIsMobile } from '@/shared/hooks/use-media-query';
import { Button } from '@/shared/ui/button';
import { useState } from 'react';
import { SubjectPickerContainer } from '@/features/curriculum';
import { LoadError } from '@/shared/ui/load-error';
import { Skeleton } from '@/shared/ui/skeleton';
import { SearchBox } from '@/shared/ui/search-box';
import { Pagination } from '@/shared/ui/pagination';
import { Checkbox } from '@/shared/ui/checkbox';
import { M } from '../configurations/messages.const';
import { useItems } from '../hooks/question-bank.queries';
import type { Filters } from '../models/question-bank';
import { ScopeField, Criteria } from '../views/filters.view';

type Props = { context?: number; changeContext?: (id?: number) => void } & (
	| { open: (id: number) => void; subjectId?: undefined; selected?: undefined }
	| { subjectId: number; selected: number[]; open: (id: number) => void }
);
export function BankList({ subjectId, selected, open, context, changeContext }: Props) {
	const mobile = useIsMobile();
	const [pickerKey, resetPicker] = useState(0);
	const [filter, set] = useState<Filters>({
		scope: subjectId ? 'all' : 'mine',
		subjectId: subjectId ?? context,
		page: 1,
	});
	const update = (patch: Partial<Filters>) => set((f) => ({ ...f, ...patch, page: 1 }));
	const q = useItems(filter);
	const filtered = Boolean(
		filter.search || filter.tag || filter.topicId || filter.questionType != null ||
		filter.cognitiveLevel != null || (filter.subjectId && !subjectId),
	);
	function clearFilters() {
		if (!subjectId) changeContext?.(undefined);
		resetPicker((v) => v + 1);
		set({ scope: filter.scope, subjectId, page: 1 });
	}
	return (
		<div className="space-y-4">
			{!subjectId && (
				<details
					open={!mobile}
					className="rounded-lg border border-border-default bg-surface p-4"
				>
					<summary className="min-h-11 cursor-pointer py-2 font-semibold">
						{M.context}
					</summary>
					<SubjectPickerContainer
						key={pickerKey}
						optional
						idPrefix="bank-list"
						subjectId={filter.subjectId}
						topicId={filter.topicId}
						onSubjectChange={(s) => {
							changeContext?.(s?.id);
							update({ subjectId: s?.id, topicId: undefined });
						}}
						onTopicChange={(v) => update({ topicId: v ?? undefined })}
					/>
				</details>
			)}
			<div className="grid gap-3 sm:grid-cols-3">
				<ScopeField value={filter.scope} change={(scope) => update({ scope })} />
				<Criteria value={filter} change={(k, v) => update({ [k]: v ?? undefined })} />
			</div>
			<div className="grid gap-3 sm:grid-cols-2">
				{(['search', 'tag'] as const).map((k) => (
					<SearchBox
						key={k}
						ariaLabel={M[k]}
						placeholder={M[k]}
						value={filter[k] ?? ''}
						onChange={(v) => update({ [k]: v || undefined })}
					/>
				))}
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
											item.subjectName,
											item.topicName,
											item.questionType,
											item.cognitiveLevel,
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
						pageSize={10}
						totalCount={q.data.totalCount}
						onPageChange={(page) => set({ ...filter, page })}
					/>
				</>
			)}
		</div>
	);
}
