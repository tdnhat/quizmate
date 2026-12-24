import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { Search, X } from '@/shared/icons';
import { Button } from '../button';
import { Input } from '../input';
import { UI_MESSAGES } from '../ui-messages.const';

export interface SearchBoxProps {
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	ariaLabel: string;
	debounceMs?: number;
	width?: string;
	className?: string;
}

export function SearchBox({
	value,
	onChange,
	placeholder,
	ariaLabel,
	debounceMs = 350,
	width,
	className,
}: SearchBoxProps) {
	const [draft, setDraft] = useState(value);
	const onChangeRef = useRef(onChange);
	onChangeRef.current = onChange;

	useEffect(() => {
		setDraft(value);
	}, [value]);

	useEffect(() => {
		if (draft === value) return;
		const timer = window.setTimeout(() => {
			onChangeRef.current(draft);
		}, debounceMs);
		return () => window.clearTimeout(timer);
	}, [draft, value, debounceMs]);

	const handleClear = () => {
		setDraft('');
		onChangeRef.current('');
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		if (event.key === 'Escape' && draft.length > 0) {
			event.preventDefault();
			handleClear();
		}
	};

	return (
		<div
			className={cn('relative flex min-w-0 max-w-full items-center', className)}
			style={width ? { width } : undefined}
		>
			<Search
				className="pointer-events-none absolute left-3 z-10 h-4 w-4 text-text-muted"
				aria-hidden="true"
			/>
			<Input
				type="search"
				value={draft}
				onChange={(event) => setDraft(event.target.value)}
				onKeyDown={handleKeyDown}
				placeholder={placeholder}
				aria-label={ariaLabel}
				className="pl-9 pr-8 [&::-webkit-search-cancel-button]:hidden"
			/>
			{draft.length > 0 && (
				<Button
					type="button"
					variant="secondary"
					size="icon"
					onClick={handleClear}
					aria-label={UI_MESSAGES.searchBox.clearLabel}
					className="absolute right-1 z-10 h-7 w-7 text-text-muted hover:text-text-primary"
				>
					<X className="h-3.5 w-3.5" aria-hidden="true" />
				</Button>
			)}
		</div>
	);
}
