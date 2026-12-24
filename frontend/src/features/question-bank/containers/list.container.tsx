import { useSession } from '@/shared/auth/use-session';
import { useSubject } from '@/features/curriculum';
import { localize } from '@/lib/language';
import { lazy, Suspense } from 'react';
import { Button } from '@/shared/ui/button';
import { subjectLabel } from '@/features/curriculum';
import { questionLabel } from '@/shared/question-labels';
import { EmptyState } from '@/shared/ui/empty-state';
import { LIST_PAGE_SIZES } from '@/shared/api/list-paging';
import { QUESTION_TYPES } from '@/shared/types/enums';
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
	| {
			detail?: (rows: Item[], total: number) => ReactNode;
			filter: Filters;
			onChange: (next: Filters, replace: boolean) => void;
			subjectId?: undefined;
			selected?: undefined;
	  }
	| { subjectId: number; selected: number[] }
);

function options(values: readonly string[]) {
	return {
		'': M.any,
		...Object.fromEntries(values.map((v, i) => [i, questionLabel(v)])),
	};
}

const PersonalTopics = lazy(() =>
	import('@/features/curriculum-management').then((m) => ({ default: m.TopicsDialogContainer })),
);
export function BankList(props: Props) {
	const { user } = useSession();
	const [topicsOpen, setTopicsOpen] = useState(false);
	const { subjectId, selected, open } = props;
	const [pickerKey, resetPicker] = useState(0);
	const [importFilter, setImportFilter] = useState<Filters>({
		scope: 'all',
		subjectId,
		page: 1,
		pageSize: 20,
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
	const subject = useSubject(topicsOpen ? filter.subjectId : undefined);
	const filtered = Boolean(
		filter.search ||
			filter.tag ||
			filter.topicId ||
			filter.questionType != null ||
			filter.cognitiveLevel != null ||
			(filter.subjectId && !subjectId),
	);
	function clearFilters() {
		resetPicker((v) => v + 1);
		set({ scope: filter.scope, subjectId, page: 1, pageSize: filter.pageSize });
	}
	return (
		<div className="space-y-4">
			{'filter' in props && props.detail?.(q.data?.items ?? [], q.data?.totalCount ?? 0)}
			<section className="flex min-w-0 flex-col-reverse gap-4">
				{!subjectId && (
					<div className="min-w-0 space-y-3 rounded-container border border-brand-default/25 bg-brand-subtle/40 p-4 sm:p-5">
						<div className="flex flex-wrap items-start justify-between gap-3">
							<div className="min-w-0 space-y-1">
								<h3 className="font-semibold text-text-default">
									{selected ? (
										M.context
									) : (
										<>
											<span className="sm:hidden">
												{localize('Custom topics', 'Chủ đề riêng')}
											</span>
											<span className="hidden sm:inline">
												{localize(
													'My custom topics',
													'Chủ đề tùy chỉnh của giáo viên',
												)}
											</span>
										</>
									)}
									{filter.subjectId
										? ` · ${M.activeFilters(filter.topicId ? 2 : 1)}`
										: ''}
								</h3>
								{!selected && (
									<p className="hidden text-sm text-text-secondary sm:block">
										{localize(
											'Create, edit or delete personal topics outside the official curriculum to classify questions.',
											'Tạo, sửa hoặc xóa chủ đề riêng ngoài chương trình chính thức để phân loại câu hỏi.',
										)}
									</p>
								)}
							</div>
							{user && !selected && (
								<Button
									size="sm"
									disabled={!filter.subjectId}
									onClick={() => setTopicsOpen(true)}
								>
									<span className="hidden lg:inline">
										{localize('+ Create custom topic', '+ Tạo chủ đề riêng')}
									</span>
									<span className="lg:hidden">
										{localize('+ New', '+ Tạo mới')}
									</span>
								</Button>
							)}
						</div>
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
						{topicsOpen && subject.isError && (
							<LoadError mode="inline" onRetry={() => void subject.refetch()} />
						)}
						{user && topicsOpen && subject.data && (
							<Suspense fallback={<Skeleton className="h-16" />}>
								<PersonalTopics
									ownerId={user.id}
									subject={subject.data}
									onOpenChange={setTopicsOpen}
								/>
							</Suspense>
						)}
						{!filter.subjectId && (
							<p className="text-xs text-text-muted">{M.gradeRequiresSubject}</p>
						)}
					</div>
				)}
				<div className="flex flex-wrap items-end gap-3">
					<ScopeField value={filter.scope} change={(scope) => update({ scope })} />
					<div className="min-w-0 grow basis-80">
						<ListToolbar
							inline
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
								{
									key: 'questionType',
									label: M.type,
									value: String(filter.questionType ?? ''),
									options: options(QUESTION_TYPES),
								},
								{
									key: 'cognitiveLevel',
									label: M.level,
									value: String(filter.cognitiveLevel ?? ''),
									options: options(levels),
								},
							]}
						/>
					</div>
				</div>
			</section>
			{!selected && (
				<h2 className="sr-only">
					{M.list}{' '}
					{q.data && <span className="text-brand-strong">({q.data.totalCount})</span>}
				</h2>
			)}
			{q.isError ? (
				<LoadError mode="inline" onRetry={() => void q.refetch()} />
			) : !q.data ? (
				<Skeleton className="h-32" />
			) : (
				<>
					{!q.data.totalCount &&
						(filtered ? (
							<EmptyState
								variant="no-results"
								title={M.empty}
								onClearFilters={clearFilters}
							/>
						) : (
							<EmptyState
								variant="none-yet"
								title={
									subjectId
										? M.noSubjectQuestions
										: filter.scope === 'mine'
											? M.noMine
											: M.noQuestions
								}
								action={
									filter.scope === 'all'
										? undefined
										: {
												label: M.browseAll,
												onClick: () => update({ scope: 'all' }),
											}
								}
							/>
						))}
					<ul className="min-w-0 space-y-3 [&>li]:rounded-container [&>li]:border [&>li]:border-border-default [&>li]:bg-surface">
						{q.data.items.map((item) => {
							const content = (
								<span className="grid min-w-0 flex-1 gap-2">
									<span className="flex flex-wrap items-center gap-2 text-xs font-semibold text-brand-strong">
										<span className="rounded-full bg-brand-subtle px-3 py-1 text-brand-on-subtle">
											<span className="hidden lg:inline">
												{questionLabel(item.cognitiveLevel)} (
												{item.cognitiveLevel}) ·{' '}
												{questionLabel(item.questionType)} (
												{item.questionType})
											</span>
											<span className="lg:hidden">
												{item.questionType} · {item.cognitiveLevel}
											</span>
										</span>
									</span>
									<span className="line-clamp-2 break-words text-base font-semibold">
										{item.text}
									</span>
									<span className="sr-only">
										{[
											subjectLabel(item.subjectName),
											item.topicName,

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
										<label className="flex items-center gap-3 p-4">
											<Checkbox
												checked={selected.includes(item.id)}
												onCheckedChange={() => open(item.id)}
												aria-label={item.text}
											/>
											{content}
										</label>
									) : (
										<button
											id={'bank-item-' + item.id}
											type="button"
											className="flex w-full min-w-0 items-center justify-between gap-4 p-4 text-left hover:bg-brand-subtle/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring"
											onClick={() => open(item.id)}
										>
											{content}
											<span className="hidden shrink-0 rounded-control border border-border-control bg-surface px-3.5 py-2 text-sm font-medium text-text-default sm:inline-flex">
												<span className="hidden lg:inline">
													{localize('Edit', 'Chỉnh sửa')}
												</span>
												<span className="lg:hidden">
													{localize('Edit', 'Sửa')}
												</span>
											</span>
										</button>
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
