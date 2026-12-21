import { StudioSelect } from './studio-select.view';
import { useEffect, useMemo, useRef, useState } from 'react';
import { localize } from '@/lib/language';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { AlertCircle, GripVertical, Plus, Search } from '@/shared/icons';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

interface TypeFilterOption {
	value: string;
	label: string;
	count: number;
}

interface Props {
	items: {
		id: string;
		text: string;
		type?: string;
		typeLabel?: string;
		points?: number;
		issues?: number;
	}[];
	active: number;
	disabled: boolean;
	typeFilters?: TypeFilterOption[];
	typeFilter?: string | null;
	onSelectTypeFilter?: (type: string | null) => void;
	onOpenCommand?: () => void;
	add: () => void;
	select: (index: number) => void;
	move: (from: number, to: number) => void;
}

export function QuestionOutline({
	items,
	active,
	disabled,
	typeFilters = [],
	typeFilter,
	onSelectTypeFilter,
	onOpenCommand,
	add,
	select,
	move,
}: Props) {
	const current = useRef<HTMLLIElement>(null);
	const focusMoved = useRef(false);
	const [dropTarget, setDropTarget] = useState<string>();
	const [query, setQuery] = useState('');
	const activeId = items[active]?.id;
	const isFiltering = query.trim().length > 0 || Boolean(typeFilter);
	const visibleItems = useMemo(() => {
		const indexed = items.map((item, index) => ({ item, index }));
		const needle = query.trim().toLowerCase();
		return indexed.filter(({ item, index }) => {
			if (typeFilter && item.type !== typeFilter) return false;
			if (!needle) return true;
			return (
				(item.text || M.untitled).toLowerCase().includes(needle) ||
				(item.typeLabel?.toLowerCase().includes(needle) ?? false) ||
				`q-${index + 1}`.includes(needle) ||
				String(index + 1).includes(needle)
			);
		});
	}, [items, query, typeFilter]);
	useEffect(() => {
		if (focusMoved.current) {
			current.current
				?.querySelector<HTMLButtonElement>('[aria-current="step"]')
				?.focus({ preventScroll: true });
			focusMoved.current = false;
		}
		current.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
	}, [active, activeId]);

	return (
		<nav
			aria-label={M.questionsSectionTitle}
			className="studio-outline min-w-0 border-b border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] px-3 py-2 lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:border-b-0 lg:border-r lg:px-3 lg:py-3"
		>
			<div className="mb-2 hidden items-center justify-between lg:flex">
				<h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--studio-ink-muted)]">
					{M.questionsSectionTitle} ({items.length})
				</h2>
			</div>
			<h2 className="sr-only lg:hidden">{M.questionsSectionTitle}</h2>

			<div className="relative mb-2 hidden lg:block">
				<Search
					aria-hidden="true"
					className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--studio-ink-subtle)]"
				/>
				<input
					type="search"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					placeholder={localize('Search questions…', 'Tìm câu hỏi…')}
					aria-label={localize('Search questions', 'Tìm câu hỏi')}
					className="h-9 w-full rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-[var(--studio-bg-deep)] pr-14 pl-8 text-xs text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-subtle)] focus:border-[var(--studio-accent)] focus:outline-none"
				/>
				{onOpenCommand && (
					<button
						type="button"
						onClick={onOpenCommand}
						aria-label={localize('Open command palette', 'Mở bảng lệnh nhanh')}
						className="studio-kbd absolute top-1/2 right-1.5 -translate-y-1/2 hover:border-[var(--studio-accent-bright)] hover:text-[var(--studio-ink)]"
					>
						Ctrl+K
					</button>
				)}
			</div>

			{typeFilters.length >= 2 && onSelectTypeFilter && (
				<StudioSelect
					compact={!typeFilter}
					className="studio-filter"
					aria-label={localize('Filter by type', 'Lọc theo dạng câu')}
					value={typeFilter ?? 'all'}
					onValueChange={(value) => onSelectTypeFilter(value === 'all' ? null : value)}
					options={[
						{ value: 'all', label: localize('All types', 'Tất cả dạng câu') },
						...typeFilters.map(({ value, label, count }) => ({
							value,
							label: label + ' (' + count + ')',
						})),
					]}
				/>
			)}

			<ol className="flex min-w-0 gap-1.5 overflow-x-auto py-1 lg:-mx-3 lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-0 lg:overflow-x-hidden lg:overflow-y-auto lg:border-t lg:border-[var(--studio-border)] lg:py-0">
				{visibleItems.map(({ item, index: i }) => (
					<li
						key={item.id}
						ref={active === i ? current : undefined}
						onDragOver={(e) => {
							if (
								disabled ||
								isFiltering ||
								!e.dataTransfer.types.includes('application/x-quizmate-question')
							)
								return;
							e.preventDefault();
							setDropTarget(item.id);
						}}
						onDragLeave={(e) => {
							if (!e.currentTarget.contains(e.relatedTarget as Node | null))
								setDropTarget(undefined);
						}}
						onDrop={(e) => {
							e.preventDefault();
							setDropTarget(undefined);
							if (isFiltering) return;
							const from = items.findIndex(
								(q) =>
									q.id ===
									e.dataTransfer.getData('application/x-quizmate-question'),
							);
							if (!disabled && from >= 0 && from !== i) move(from, i);
						}}
						data-drop={dropTarget === item.id || undefined}
						className="group/row flex shrink-0 items-center rounded-[var(--studio-radius-md)] data-[drop]:bg-[var(--studio-accent-soft)] data-[drop]:ring-1 data-[drop]:ring-inset data-[drop]:ring-[var(--studio-accent)] lg:min-w-0"
					>
						<span
							aria-hidden="true"
							title={M.reorderHint}
							draggable={!disabled && !isFiltering && items.length > 1}
							onDragStart={(e) => {
								e.dataTransfer.effectAllowed = 'move';
								e.dataTransfer.setData('application/x-quizmate-question', item.id);
							}}
							onDragEnd={() => setDropTarget(undefined)}
							className="hidden min-h-11 w-4 shrink-0 items-center justify-center text-[var(--studio-ink-subtle)] opacity-0 hover:text-[var(--studio-ink)] group-hover/row:opacity-100 lg:pointer-fine:flex [&[draggable=true]]:cursor-grab active:cursor-grabbing"
						>
							<GripVertical className="pointer-events-none size-3.5" />
						</span>
						<button
							type="button"
							disabled={disabled}
							aria-current={active === i ? 'step' : undefined}
							onClick={() => select(i)}
							aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
							onKeyDown={(event) => {
								if (
									isFiltering ||
									!event.altKey ||
									!['ArrowUp', 'ArrowDown'].includes(event.key)
								)
									return;
								event.preventDefault();
								const to = i + (event.key === 'ArrowUp' ? -1 : 1);
								if (!disabled && items[to]) {
									focusMoved.current = true;
									move(i, to);
								}
							}}
							className="group flex h-auto min-h-11 min-w-11 flex-1 flex-col items-start justify-center gap-0.5 rounded-[var(--studio-radius-md)] border border-transparent bg-transparent px-2.5 py-2.5 text-left text-[13px] font-medium text-[var(--studio-ink-muted)] transition-colors hover:bg-[var(--studio-hover)] hover:text-[var(--studio-ink)] focus-visible:outline-2 focus-visible:outline-[var(--studio-accent-bright)] aria-[current=step]:bg-[var(--studio-accent-soft)] aria-[current=step]:text-[var(--studio-ink)] lg:min-w-0 lg:rounded-none lg:border-0 lg:border-l-2 lg:border-l-transparent lg:px-2 lg:aria-[current=step]:border-l-[var(--studio-accent)]"
						>
							<span className="flex w-full items-center gap-1.5">
								<span
									aria-hidden="true"
									data-qtype={item.typeLabel === 'Code' ? 'Code' : item.type}
									className="studio-type-dot shrink-0"
								/>
								<span className="truncate text-[11px] font-normal text-[var(--studio-ink-muted)]">
									{localize(`Q${i + 1}`, `Câu ${i + 1}`)}
									{item.typeLabel ? (
										<span className="hidden font-normal text-[var(--studio-ink-muted)] lg:inline">
											{' · '}
											{item.typeLabel}
										</span>
									) : null}
								</span>
								{item.issues ? (
									<Tooltip delay={300}>
										<TooltipTrigger>
											<span
												className="ml-auto flex size-4 shrink-0 items-center justify-center text-[var(--studio-error)]"
												role="img"
												aria-label={M.issues(item.issues)}
											>
												<AlertCircle
													className="size-3.5"
													aria-hidden="true"
												/>
											</span>
										</TooltipTrigger>
										<TooltipContent>{M.issues(item.issues)}</TooltipContent>
									</Tooltip>
								) : null}
							</span>
							<span className="sr-only lg:not-sr-only lg:w-full lg:min-w-0 lg:pl-4">
								<span className="block truncate text-[13px] font-normal text-[var(--studio-ink)]">
									{item.text.trim() || M.untitled}
								</span>
							</span>
						</button>
					</li>
				))}
				{visibleItems.length === 0 && (
					<li className="px-2 py-6 text-center text-xs text-[var(--studio-ink-subtle)]">
						{localize('No matching questions.', 'Không tìm thấy câu hỏi phù hợp.')}
					</li>
				)}
			</ol>
			<div className="mt-2 flex shrink-0 flex-wrap items-center justify-between gap-1 lg:mt-2.5 lg:border-t lg:border-[var(--studio-border)] lg:pt-2">
				<button
					type="button"
					disabled={disabled}
					onClick={add}
					className="inline-flex items-center min-h-11 flex-1 justify-start gap-1.5 rounded-[var(--studio-radius-sm)] px-2.5 text-xs font-medium text-[var(--studio-accent-bright)] shadow-none hover:bg-[var(--studio-hover)] lg:pointer-fine:min-h-9"
				>
					<Plus className="size-3.5" aria-hidden="true" />
					{M.addQuestionButton}
				</button>
			</div>
			{items[active] && (
				<span role="status" className="sr-only">
					{M.position(active + 1, items.length)}
				</span>
			)}
		</nav>
	);
}
