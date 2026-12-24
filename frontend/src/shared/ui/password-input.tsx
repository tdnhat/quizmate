import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';
import { useState, type ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { Eye, EyeOff } from '@/shared/icons';
import { Input } from './input';
import { Button } from './button';
import { UI_MESSAGES } from './ui-messages.const';

type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'> & {
	purpose?: 'password' | 'confirmation' | 'newPassword';
};

export function PasswordInput({
	id,
	disabled,
	className,
	purpose = 'password',
	...props
}: PasswordInputProps) {
	const [visible, setVisible] = useState(false);
	const action = visible ? 'hide' : 'show';
	const label = UI_MESSAGES.passwordField[purpose][action];
	const Icon = visible ? EyeOff : Eye;
	return (
		<div className="relative w-full min-w-0">
			<Input
				{...props}
				id={id}
				disabled={disabled}
				type={visible ? 'text' : 'password'}
				className={cn('h-11 pr-12 text-base', className)}
			/>
			<Tooltip delay={300}>
				<TooltipTrigger>
					<Button
						type="button"
						variant="outline"
						size="icon"
						disabled={disabled}
						aria-controls={id}
						aria-label={label}
						className="absolute right-1.5 top-1/2 size-8 -translate-y-1/2 border-0 bg-transparent text-text-subtle hover:bg-surface-muted hover:text-text-default"
						onClick={() => setVisible((v) => !v)}
					>
						<Icon className="size-4" aria-hidden="true" />
					</Button>
				</TooltipTrigger>
				<TooltipContent>{label}</TooltipContent>
			</Tooltip>
		</div>
	);
}
