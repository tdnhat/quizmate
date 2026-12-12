import * as React from 'react';
import { TextInput, type TextInputType } from '@astryxdesign/core/TextInput';
import { cn } from '@/lib/cn';

const ASTRYX_INPUT_TYPES = new Set<string>(['text', 'password', 'email', 'search', 'tel', 'url']);

function Input({
	className,
	type = 'text',
	value,
	onChange,
	disabled,
	readOnly,
	required,
	autoComplete,
	placeholder,
	id,
	name,
	'aria-label': ariaLabel,
	'aria-invalid': ariaInvalid,
	ref,
	...props
}: React.ComponentProps<'input'>) {
	if (value !== undefined && ASTRYX_INPUT_TYPES.has(type)) {
		return (
			<TextInput
				ref={ref}
				id={id}
				htmlName={name}
				type={type as TextInputType}
				label={ariaLabel ?? (id ? '' : (placeholder ?? ''))}
				isLabelHidden
				value={String(value)}
				onChange={(_val, e) => onChange?.(e)}
				isDisabled={disabled}
				isReadOnly={readOnly}
				isRequired={required}
				autoComplete={autoComplete}
				placeholder={placeholder}
				width="100%"
				status={ariaInvalid ? { type: 'error' } : undefined}
				controlClassName={cn(
					'min-h-9 bg-surface text-text-primary md:[--text-body-size:0.875rem]',
					className,
				)}
				onKeyDown={props.onKeyDown}
				hasAutoFocus={props.autoFocus}
				aria-describedby={props['aria-describedby']}
				aria-label={ariaLabel}
			/>
		);
	}

	return (
		<input
			ref={ref}
			id={id}
			name={name}
			type={type}
			value={value}
			onChange={onChange}
			disabled={disabled}
			readOnly={readOnly}
			required={required}
			autoComplete={autoComplete}
			placeholder={placeholder}
			aria-label={ariaLabel}
			aria-invalid={ariaInvalid}
			data-slot="input"
			className={cn(
				'border-input file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground flex h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
				'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]',
				'aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive',
				className,
			)}
			{...props}
		/>
	);
}

export { Input };
