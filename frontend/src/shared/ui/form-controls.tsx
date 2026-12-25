import * as React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cn } from '@/shared/lib/cn';

export interface CheckboxFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
	label: string;
	description?: string;
}

export const CheckboxField = React.forwardRef<HTMLInputElement, CheckboxFieldProps>(
	({ id, label, description, className, ...props }, ref) => {
		const generatedId = React.useId();
		const fieldId = id ?? generatedId;
		return (
			<label
				htmlFor={fieldId}
				className={cn('inline-flex min-h-[44px] cursor-pointer items-center gap-3', className)}
			>
				<input
					ref={ref}
					id={fieldId}
					type="checkbox"
					className="size-4.5 rounded-sm border-border-control accent-brand-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
					{...props}
				/>
				<span className="flex flex-col">
					<span className="text-sm font-medium text-text-default">{label}</span>
					{description && <span className="type-caption text-text-muted">{description}</span>}
				</span>
			</label>
		);
	},
);
CheckboxField.displayName = 'CheckboxField';

export interface RadioFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
	label: string;
}

export const RadioField = React.forwardRef<HTMLInputElement, RadioFieldProps>(
	({ id, label, className, ...props }, ref) => {
		const generatedId = React.useId();
		const fieldId = id ?? generatedId;
		return (
			<label
				htmlFor={fieldId}
				className={cn('inline-flex min-h-[44px] cursor-pointer items-center gap-3', className)}
			>
				<input
					ref={ref}
					id={fieldId}
					type="radio"
					className="size-4.5 accent-brand-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
					{...props}
				/>
				<span className="text-sm font-medium text-text-default">{label}</span>
			</label>
		);
	},
);
RadioField.displayName = 'RadioField';

export interface SwitchFieldProps {
	id?: string;
	label: string;
	checked: boolean;
	onCheckedChange: (checked: boolean) => void;
	disabled?: boolean;
	description?: string;
}

export function SwitchField({
	id,
	label,
	checked,
	onCheckedChange,
	disabled,
	description,
}: SwitchFieldProps) {
	const generatedId = React.useId();
	const fieldId = id ?? generatedId;
	return (
		<div className="flex min-h-[44px] items-center justify-between gap-4">
			<label htmlFor={fieldId} className="flex flex-col cursor-pointer">
				<span className="text-sm font-medium text-text-default">{label}</span>
				{description && <span className="type-caption text-text-muted">{description}</span>}
			</label>
			<SwitchPrimitive.Root
				id={fieldId}
				checked={checked}
				onCheckedChange={onCheckedChange}
				disabled={disabled}
				className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-border-control bg-surface-muted transition-colors data-[state=checked]:border-brand-default data-[state=checked]:bg-brand-default disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
			>
				<SwitchPrimitive.Thumb className="block size-4.5 translate-x-0.5 rounded-full bg-white transition-transform data-[state=checked]:translate-x-[21px]" />
			</SwitchPrimitive.Root>
		</div>
	);
}
