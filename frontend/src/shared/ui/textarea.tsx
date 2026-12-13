import * as React from 'react';
import { TextArea as AstryxTextArea } from '@astryxdesign/core/TextArea';
import { cn } from '@/lib/cn';

function Textarea({
	className,
	value,
	onChange,
	disabled,
	readOnly,
	required,
	placeholder,
	rows,
	id,
	name,
	'aria-label': ariaLabel,
	'aria-invalid': ariaInvalid,
	ref,
	...props
}: React.ComponentProps<'textarea'>) {
	if (value !== undefined) {
		return (
			<AstryxTextArea
				ref={ref}
				id={id}
				htmlName={name}
				// With an id, the FormField <label htmlFor> names the control; a hidden
				// Astryx label would be appended to that name.
				label={ariaLabel ?? (id ? '' : (placeholder ?? ''))}
				isLabelHidden
				value={String(value)}
				onChange={(_val, e) => onChange?.(e)}
				isDisabled={disabled}
				isReadOnly={readOnly}
				isRequired={required}
				placeholder={placeholder}
				rows={rows}
				width="100%"
				status={ariaInvalid ? { type: 'error' } : undefined}
				controlClassName={cn(
					'bg-surface text-text-primary md:[--text-body-size:0.875rem]',
					className,
				)}
				onBlur={props.onBlur}
				onFocus={props.onFocus}
				hasAutoFocus={props.autoFocus}
				aria-describedby={props['aria-describedby']}
				aria-label={ariaLabel}
			/>
		);
	}

	return (
		<textarea
			ref={ref}
			id={id}
			name={name}
			value={value}
			onChange={onChange}
			disabled={disabled}
			readOnly={readOnly}
			required={required}
			placeholder={placeholder}
			rows={rows}
			aria-label={ariaLabel}
			aria-invalid={ariaInvalid}
			data-slot="textarea"
			className={cn(
				'border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive flex field-sizing-content min-h-16 w-full rounded-md border bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
				className,
			)}
			{...props}
		/>
	);
}

export { Textarea };
