import { useEffect, useMemo, useRef, useState } from 'react';
import { localize } from '@/lib/language';
import { Search, type LucideIcon } from '@/shared/icons';
import { Dialog, DialogContent, DialogTitle } from '@/shared/ui/dialog';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';

export interface StudioCommandItem {
	id: string;
	label: string;
	group: 'action' | 'question';
	icon?: LucideIcon;
	shortcut?: string;
	meta?: string;
	disabled?: boolean;
	onSelect: () => void;
}

interface Props {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	items: StudioCommandItem[];
}

export function StudioCommandPalette({ open, onOpenChange, items }: Props) {
	const [query, setQuery] = useState('');
	const [cursor, setCursor] = useState(0);
	const inputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (!open) {
			setQuery('');
			setCursor(0);
			return;
		}
		window.requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
	}, [open]);

	const filtered = useMemo(() => {
		const needle = query.trim().toLowerCase();
		if (!needle) return items;
		return items.filter(
			(item) =>
				item.label.toLowerCase().includes(needle) ||
				(item.meta?.toLowerCase().includes(needle) ?? false),
		);
	}, [items, query]);

	const activeIndex = filtered.length ? Math.min(cursor, filtered.length - 1) : -1;

	const run = (item: StudioCommandItem | undefined) => {
		if (!item || item.disabled) return;
		onOpenChange(false);
		item.onSelect();
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="studio-workbench-overlay gap-0 overflow-hidden rounded-[var(--studio-radius-lg)] border border-[var(--studio-border-strong)] bg-[var(--studio-overlay)] p-0 shadow-[var(--studio-shadow-modal)] sm:max-w-xl [&>button]:hidden">
				<DialogTitle className="sr-only">
					{localize('Command palette', 'Bảng lệnh nhanh')}
				</DialogTitle>
				<div className="flex items-center gap-2.5 border-b border-[var(--studio-border)] px-3.5 py-2.5">
					<Search className="size-4 shrink-0 text-[var(--studio-ink-subtle)]" aria-hidden="true" />
					<input
						ref={inputRef}
						type="text"
						value={query}
						onChange={(event) => {
							setQuery(event.target.value);
							setCursor(0);
						}}
						onKeyDown={(event) => {
							if (event.key === 'ArrowDown') {
								event.preventDefault();
								setCursor((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
							} else if (event.key === 'ArrowUp') {
								event.preventDefault();
								setCursor((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
							} else if (event.key === 'Enter' && activeIndex >= 0) {
								event.preventDefault();
								run(filtered[activeIndex]);
							}
						}}
						placeholder={localize('Search questions or commands…', 'Tìm câu hỏi hoặc lệnh…')}
						aria-label={localize('Search questions or commands', 'Tìm câu hỏi hoặc lệnh')}
						className="h-9 min-w-0 flex-1 bg-transparent text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-ink-subtle)] focus:outline-none"
					/>
					<kbd className="studio-kbd shrink-0">Ctrl+K</kbd>
				</div>

				<ul
					role="listbox"
					aria-label={localize('Commands', 'Danh sách lệnh')}
					className="max-h-[min(60dvh,22rem)] space-y-0.5 overflow-y-auto p-1.5"
				>
					{filtered.length === 0 ? (
						<li className="px-3 py-8 text-center text-sm text-[var(--studio-ink-muted)]">
							{localize('No matching commands or questions.', 'Không tìm thấy lệnh hoặc câu hỏi phù hợp.')}
						</li>
					) : (
						filtered.map((item, index) => {
							const Icon = item.icon;
							const isActive = index === activeIndex;
							return (
								<li key={item.id} role="option" aria-selected={isActive}>
									<button
										type="button"
										disabled={item.disabled}
										onMouseEnter={() => setCursor(index)}
										onClick={() => run(item)}
										className={`flex min-h-11 w-full items-center gap-2.5 rounded-[var(--studio-radius-sm)] px-3 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
											isActive
												? 'bg-[var(--studio-accent)] font-medium text-[var(--text-on-brand)]'
												: 'text-[var(--studio-ink)] hover:bg-[var(--studio-hover)]'
										}`}
									>
										{Icon ? (
											<Icon
												aria-hidden="true"
												className={`size-4 shrink-0 ${isActive ? 'text-[var(--text-on-brand)]' : 'text-[var(--studio-ink-muted)]'}`}
											/>
										) : (
											<span
												aria-hidden="true"
												className={`w-8 shrink-0 font-mono text-[11px] font-semibold tabular-nums ${
													isActive ? 'text-[var(--text-on-brand)]' : 'text-[var(--studio-accent-bright)]'
												}`}
											>
												{item.meta}
											</span>
										)}
										<span className="min-w-0 flex-1 truncate">{item.label || M.untitled}</span>
										{Icon && item.meta && (
											<span
												className={`shrink-0 font-mono text-[11px] ${
													isActive ? 'text-[var(--text-on-brand)]' : 'text-[var(--studio-ink-subtle)]'
												}`}
											>
												{item.meta}
											</span>
										)}
										{item.shortcut && (
											<kbd
												className={
													isActive
														? 'inline-flex items-center rounded border border-[var(--text-on-brand)]/30 bg-[var(--text-on-brand)]/15 px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-on-brand)]'
														: 'studio-kbd'
												}
											>
												{item.shortcut}
											</kbd>
										)}
									</button>
								</li>
							);
						})
					)}
				</ul>

				<div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--studio-border)] bg-[var(--studio-bg-deep)] px-3.5 py-2 text-[11px] text-[var(--studio-ink-subtle)]">
					<span className="flex items-center gap-3">
						<span className="inline-flex items-center gap-1">
							<kbd className="studio-kbd">↑↓</kbd>
							{localize('Navigate', 'Di chuyển')}
						</span>
						<span className="inline-flex items-center gap-1">
							<kbd className="studio-kbd">Enter</kbd>
							{localize('Select', 'Chọn')}
						</span>
						<span className="inline-flex items-center gap-1">
							<kbd className="studio-kbd">Esc</kbd>
							{localize('Close', 'Đóng')}
						</span>
					</span>
				</div>
			</DialogContent>
		</Dialog>
	);
}
