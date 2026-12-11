import * as React from 'react';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';

export interface CheckboxProps
	extends Omit<React.ComponentProps<'input'>, 'checked' | 'value' | 'onChange' | 'type' | 'size'> {
	checked?: boolean | 'indeterminate';
	onCheckedChange?: (checked: boolean) => void;
}

function Checkbox({
	className,
	checked = false,
	onCheckedChange,
	disabled,
	id,
	name,
	ref,
	onFocus,
	onBlur,
	'aria-label': ariaLabel,
	'aria-describedby': ariaDescribedBy,
	'aria-invalid': ariaInvalid,
}: CheckboxProps) {
	return (
		<CheckboxInput
			ref={ref}
			id={id}
			htmlName={name}
			label={ariaLabel ?? 'Checkbox'}
			isLabelHidden
			value={checked}
			onChange={(nextChecked) => onCheckedChange?.(nextChecked)}
			isDisabled={disabled}
			status={ariaInvalid ? { type: 'error' } : undefined}
			onFocus={onFocus}
			onBlur={onBlur}
			aria-label={ariaLabel}
			aria-describedby={ariaDescribedBy}
			className={className}
		/>
	);
}

export { Checkbox };
