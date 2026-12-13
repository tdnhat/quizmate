import { useState, type ComponentProps } from 'react';
import { Input } from './input';
import { Button } from './button';
import { UI_MESSAGES } from './ui-messages.const';

export function PasswordInput({ id, disabled, ...props }: Omit<ComponentProps<'input'>, 'type'>) {
	const [visible, setVisible] = useState(false);
	return (
		<div className="relative min-w-0">
			<Input
				{...props}
				id={id}
				disabled={disabled}
				type={visible ? 'text' : 'password'}
				className="h-11 pr-20 text-base"
			/>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				disabled={disabled}
				aria-controls={id}
				className="absolute inset-y-0 right-0 h-11 min-w-16 text-brand"
				onClick={() => setVisible((v) => !v)}
			>
				{visible ? UI_MESSAGES.passwordField.hide : UI_MESSAGES.passwordField.show}
			</Button>
		</div>
	);
}
