import * as React from 'react';
import { ChevronRight, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';

interface TopbarSlotState {
	left: React.ReactNode;
	right: React.ReactNode;
	hasSlot: boolean;
}

interface TopbarContextValue {
	slot: TopbarSlotState;
	setSlot: (next: TopbarSlotState) => void;
}

const EMPTY_SLOT: TopbarSlotState = { left: null, right: null, hasSlot: false };

const TopbarContext = React.createContext<TopbarContextValue | null>(null);

export function TopbarProvider({ children }: { children: React.ReactNode }) {
	const [slot, setSlot] = React.useState<TopbarSlotState>(EMPTY_SLOT);
	const value = React.useMemo(() => ({ slot, setSlot }), [slot]);
	return <TopbarContext.Provider value={value}>{children}</TopbarContext.Provider>;
}

export function useTopbarSlot() {
	return React.useContext(TopbarContext)?.slot ?? EMPTY_SLOT;
}

/**
 * Lets any route inside AppShell declare its exact Stitch Topbar left/right content
 * without hardcoding route maps or duplicating page titles inside AppShell.
 */
export function TopbarSlot({
	left = null,
	right = null,
}: {
	left?: React.ReactNode;
	right?: React.ReactNode;
}) {
	const ctx = React.useContext(TopbarContext);
	const setSlot = ctx?.setSlot;

	React.useLayoutEffect(() => {
		if (!setSlot) return;
		setSlot({ left, right, hasSlot: true });
	}, [setSlot, left, right]);

	React.useLayoutEffect(() => {
		if (!setSlot) return;
		return () => setSlot(EMPTY_SLOT);
	}, [setSlot]);

	return null;
}

export interface TopbarSearchInputProps {
	value?: string;
	onChange?: (next: string) => void;
	onSubmit?: (value: string) => void;
	placeholder?: string;
	ariaLabel?: string;
	shortcutHint?: string;
	className?: string;
}

/** Stitch-aligned Topbar search input (h-10, surface-subtle/60, focus white + cyan border). */
export function TopbarSearchInput({
	value,
	onChange,
	onSubmit,
	placeholder = 'Tìm kiếm...',
	ariaLabel = 'Tìm kiếm',
	shortcutHint,
	className,
}: TopbarSearchInputProps) {
	const inputRef = React.useRef<HTMLInputElement>(null);
	const isControlled = value !== undefined && onChange !== undefined;

	React.useEffect(() => {
		if (!shortcutHint) return;
		const handleKeyDown = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
				event.preventDefault();
				inputRef.current?.focus();
			}
		};
		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [shortcutHint]);

	const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const next = isControlled ? value : (inputRef.current?.value ?? '');
		onSubmit?.(next.trim());
	};

	return (
		<form
			role="search"
			onSubmit={handleSubmit}
			className={cn('relative flex w-full max-w-md items-center', className)}
		>
			<Search
				className="pointer-events-none absolute left-3.5 size-4 text-text-muted"
				aria-hidden="true"
			/>
			<input
				ref={inputRef}
				type="search"
				name="q"
				aria-label={ariaLabel}
				value={isControlled ? value : undefined}
				onChange={isControlled ? (e) => onChange(e.target.value) : undefined}
				placeholder={placeholder}
				className={cn(
					'h-10 w-full rounded-control border border-border-control bg-surface-subtle/60 pl-10 text-type-small text-text-default placeholder:text-text-muted transition-colors focus:border-brand-default focus:bg-surface-default focus:outline-none focus:ring-2 focus:ring-brand-subtle',
					isControlled && value ? 'pr-9' : shortcutHint ? 'pr-14' : 'pr-4',
				)}
			/>
			{isControlled && value ? (
				<button
					type="button"
					aria-label="Xóa từ khóa tìm kiếm"
					onClick={() => onChange('')}
					className="absolute right-1.5 flex size-7 items-center justify-center rounded-sm text-text-muted hover:text-text-default cursor-pointer"
				>
					<X className="size-4" />
				</button>
			) : shortcutHint ? (
				<kbd className="pointer-events-none absolute right-3 hidden rounded border border-border-subtle bg-surface-default px-1.5 py-0.5 font-mono text-[10px] text-text-muted sm:inline-block">
					{shortcutHint}
				</kbd>
			) : null}
		</form>
	);
}

export interface TopbarBreadcrumbItem {
	label: string;
	to?: string;
}

export function TopbarBreadcrumb({ items }: { items: TopbarBreadcrumbItem[] }) {
	return (
		<nav aria-label="Đường dẫn" className="flex min-w-0 items-center gap-1.5 text-type-caption text-text-muted">
			{items.map((item, idx) => {
				const isLast = idx === items.length - 1;
				return (
					<React.Fragment key={`${item.label}-${idx}`}>
						{idx > 0 && <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />}
						{item.to && !isLast ? (
							<Link
								to={item.to}
								className="truncate max-w-[160px] transition-colors hover:text-brand-strong"
							>
								{item.label}
							</Link>
						) : (
							<span className={cn('truncate max-w-[260px]', isLast && 'font-semibold text-text-default')}>
								{item.label}
							</span>
						)}
					</React.Fragment>
				);
			})}
		</nav>
	);
}
