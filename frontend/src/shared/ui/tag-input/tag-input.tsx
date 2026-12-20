import { Input } from '@ui-sdk/react/input';
import { Button as ActionButton } from '@ui-sdk/react/button';
import { type KeyboardEvent, useState } from 'react';
import { cn } from '@/lib/cn';
import { X } from '@/shared/icons';
import { Badge } from '../badge';
import { UI_MESSAGES } from '../ui-messages.const';

export interface TagInputProps {
	id?: string;
	value: string[];
	onChange: (tags: string[]) => void;
	placeholder?: string;
	maxTags?: number;
	maxLength?: number;
	invalid?: boolean;
	disabled?: boolean;
	ariaLabel?: string;
	className?: string;
}

export function TagInput({
	id,
	value,
	onChange,
	placeholder,
	maxTags,
	maxLength,
	invalid = false,
	disabled = false,
	ariaLabel,
	className,
}: TagInputProps) {
	const [inputValue, setInputValue] = useState('');

	const addTag = (raw: string) => {
		const trimmed = raw.trim();
		if (!trimmed) return;
		if (maxLength && trimmed.length > maxLength) return;
		if (maxTags && value.length >= maxTags) return;

		const lower = trimmed.toLowerCase();
		if (value.some((tag) => tag.toLowerCase() === lower)) {
			setInputValue('');
			return;
		}

		onChange([...value, trimmed]);
		setInputValue('');
	};

	const removeTag = (index: number) => {
		onChange(value.filter((_, idx) => idx !== index));
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		if (disabled) return;
		if (event.key === 'Enter' || event.key === ',') {
			event.preventDefault();
			addTag(inputValue);
		} else if (event.key === 'Backspace' && inputValue === '' && value.length > 0) {
			removeTag(value.length - 1);
		}
	};

	const isMaxReached = Boolean(maxTags && value.length >= maxTags);

	return (
		<div
			className={cn(
				'flex min-h-10 flex-wrap items-center gap-1.5 rounded-control border border-border-control bg-surface-default px-2.5 py-1.5 text-sm focus-within:border-focus-ring focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus-ring',
				invalid && 'border-danger-default focus-within:border-danger-default',
				disabled && 'cursor-not-allowed opacity-50',
				className,
			)}
		>
			{value.map((tag, index) => (
				<Badge key={tag} variant="secondary" className="max-w-full gap-1 pr-1 font-normal">
					<span className="min-w-0 truncate">{tag}</span>
					{!disabled && (
						<ActionButton
							type="button"
							onClick={() => removeTag(index)}
							aria-label={UI_MESSAGES.tagInput.removeTag(tag)}
							className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-text-secondary hover:bg-surface-muted hover:text-text-primary"
						>
							<X className="h-3 w-3" aria-hidden="true" />
						</ActionButton>
					)}
				</Badge>
			))}
			<Input
				id={id}
				type="text"
				value={inputValue}
				onChange={(event) => setInputValue(event.target.value)}
				onKeyDown={handleKeyDown}
				onBlur={() => addTag(inputValue)}
				placeholder={isMaxReached ? undefined : placeholder}
				disabled={disabled || isMaxReached}
				aria-label={ariaLabel}
				aria-invalid={invalid || undefined}
				maxLength={maxLength}
				className="min-w-0 flex-[1_1_7.5rem] bg-transparent text-sm placeholder:text-muted-foreground disabled:cursor-not-allowed"
			/>
		</div>
	);
}
