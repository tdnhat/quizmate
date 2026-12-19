import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';
import { useState, type ComponentProps } from 'react';
import { Input } from './input';
import { Button } from './button';
import { UI_MESSAGES } from './ui-messages.const';

type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'> & {
	purpose?: 'password' | 'confirmation' | 'newPassword';
};

export function PasswordInput({ id, disabled, purpose = 'password', ...props }: PasswordInputProps) {
	const [visible, setVisible] = useState(false);
	const action = visible ? 'hide' : 'show';
	const label = UI_MESSAGES.passwordField[purpose][action];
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
						aria-label={label}
						className="absolute inset-y-0 right-0 h-11 min-w-16 text-brand"
						onClick={() => setVisible((v) => !v)}
					>
						{UI_MESSAGES.passwordField[action]}
					</Button>
				</TooltipTrigger>
				<TooltipContent>{label}</TooltipContent>
			</Tooltip>
		</div>
	);
}
