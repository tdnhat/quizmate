import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';
import { useState, type ComponentProps } from 'react';
import { Input } from './input';
import { Button } from './button';
import { UI_MESSAGES } from './ui-messages.const';

export function PasswordInput({ id, disabled, ...props }: Omit<ComponentProps<'input'>, 'type'>) {
	const [visible, setVisible] = useState(false);
	const label = visible ? UI_MESSAGES.passwordField.hide : UI_MESSAGES.passwordField.show;
	return (
		<div className="relative min-w-0">
			<Input
				{...props}
				id={id}
				disabled={disabled}
				type={visible ? 'text' : 'password'}
				className="h-11 pr-20 text-base"
			/>
			<Tooltip delay={300}>
				<TooltipTrigger>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						disabled={disabled}
						aria-controls={id}
						className="absolute inset-y-0 right-0 h-11 min-w-16 text-brand"
						onClick={() => setVisible((v) => !v)}
					>
						{label}
					</Button>
				</TooltipTrigger>
				<TooltipContent>{label} password</TooltipContent>
			</Tooltip>
		</div>
	);
}
