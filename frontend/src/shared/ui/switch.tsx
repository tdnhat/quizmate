import * as React from 'react';
import { Switch as AstryxSwitch } from '@astryxdesign/core/Switch';

export interface SwitchProps
	extends Omit<React.ComponentProps<'input'>, 'checked' | 'value' | 'onChange' | 'type' | 'size'> {
	checked?: boolean;
	onCheckedChange?: (checked: boolean) => void;
	size?: 'sm' | 'md';
}

function Switch({
	className,
	checked = false,
	onCheckedChange,
	disabled,
	id,
	name,
	size = 'md',
	ref,
	onFocus,
	onBlur,
	'aria-label': ariaLabel,
	'aria-describedby': ariaDescribedBy,
	'aria-invalid': ariaInvalid,
}: SwitchProps) {
	return (
		<AstryxSwitch
			ref={ref}
			id={id}
			htmlName={name}
			label={ariaLabel ?? 'Toggle'}
			isLabelHidden
			value={checked}
			onChange={(nextChecked) => onCheckedChange?.(nextChecked)}
			isDisabled={disabled}
			size={size}
			status={ariaInvalid ? { type: 'error' } : undefined}
			onFocus={onFocus}
			onBlur={onBlur}
			aria-label={ariaLabel}
			aria-describedby={ariaDescribedBy}
			className={className}
		/>
	);
}

export { Switch };
