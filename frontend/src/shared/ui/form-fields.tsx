import * as React from 'react';
import { cn } from '@/shared/lib/cn';

export interface FieldWrapperProps {
	id: string;
	label: string;
	required?: boolean;
	hint?: string;
	error?: string;
	children: React.ReactNode;
	className?: string;
}

export function FieldWrapper({
	id,
	label,
	required,
	hint,
	error,
	children,
	className,
}: FieldWrapperProps) {
	return (
		<div className={cn('flex flex-col gap-1.5', className)}>
			<label htmlFor={id} className="text-sm font-medium text-text-default">
				{label}
				{required && (
					<span className="ml-0.5 text-danger-foreground" aria-hidden="true">
						*
					</span>
				)}
			</label>
			{children}
			{error ? (
				<p id={`${id}-error`} role="alert" className="text-xs font-medium text-danger-foreground">
					{error}
				</p>
			) : hint ? (
				<p id={`${id}-hint`} className="type-caption text-text-muted">
					{hint}
				</p>
			) : null}
		</div>
	);
}

const controlBase =
	'w-full rounded-control border bg-surface-default px-3.5 text-sm text-text-default placeholder:text-text-muted transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus-ring focus-visible:border-brand-default disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-text-muted';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
	error?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
	({ className, error, ...props }, ref) => (
		<input
			ref={ref}
			aria-invalid={error || undefined}
			className={cn(
				controlBase,
				'min-h-[44px] py-2',
				error ? 'border-danger-default' : 'border-border-control hover:border-text-muted',
				className,
			)}
			{...props}
		/>
	),
);
Input.displayName = 'Input';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
	error?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
	({ className, error, ...props }, ref) => (
		<textarea
			ref={ref}
			aria-invalid={error || undefined}
			className={cn(
				controlBase,
				'min-h-[96px] py-2.5 resize-y',
				error ? 'border-danger-default' : 'border-border-control hover:border-text-muted',
				className,
			)}
			{...props}
		/>
	),
);
Textarea.displayName = 'Textarea';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
	error?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
	({ className, error, children, ...props }, ref) => (
		<select
			ref={ref}
			aria-invalid={error || undefined}
			className={cn(
				controlBase,
				'select-chevron min-h-[44px] py-2 pr-10 cursor-pointer whitespace-nowrap',
				error ? 'border-danger-default' : 'border-border-control hover:border-text-muted',
				className,
			)}
			{...props}
		>
			{children}
		</select>
	),
);
Select.displayName = 'Select';
