import { type ReactNode, useId } from 'react';
import {
	Controller,
	type Control,
	type ControllerRenderProps,
	type FieldPath,
	type FieldValues,
} from 'react-hook-form';
import { cn } from '@/lib/cn';
import { Label } from '@/shared/ui/label';

export interface FormFieldProps<
	TFieldValues extends FieldValues = FieldValues,
	TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> {
	control: Control<TFieldValues>;
	name: TName;
	label: string;
	required?: boolean;
	description?: string;
	validationMessage?: string;
	className?: string;
	children: (
		field: ControllerRenderProps<TFieldValues, TName>,
		fieldProps: {
			id: string;
			'aria-invalid': boolean;
			'aria-describedby': string | undefined;
		},
	) => ReactNode;
}

export function FormField<
	TFieldValues extends FieldValues = FieldValues,
	TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
>({
	control,
	name,
	label,
	required = false,
	description,
	validationMessage,
	className,
	children,
}: FormFieldProps<TFieldValues, TName>) {
	const baseId = useId();
	const controlId = `${baseId}-control`;
	const descriptionId = `${baseId}-description`;
	const errorId = `${baseId}-error`;

	return (
		<Controller
			control={control}
			name={name}
			render={({ field, fieldState, formState }) => {
				const message = validationMessage ?? (fieldState.isTouched || formState.isSubmitted
					? fieldState.error?.message : undefined);
				const showError = Boolean(message);
				const describedBy = showError ? errorId : description ? descriptionId : undefined;

				return (
					<div className={cn('space-y-1.5', className)}>
						<Label
							htmlFor={controlId}
							data-field-error-label={showError || undefined}
							className={cn(showError && 'text-danger')}
						>
							{label}
							{required && (
								<span className="ml-1 text-danger" aria-hidden="true">
									*
								</span>
							)}
						</Label>

						{children(field, {
							id: controlId,
							'aria-invalid': showError,
							'aria-describedby': describedBy,
						})}

						{showError ? (
							<p data-field-error="" id={errorId} className="text-xs font-medium text-danger">
								{message}
							</p>
						) : (
							description && (
								<p id={descriptionId} className="text-xs text-text-muted">
									{description}
								</p>
							)
						)}
					</div>
				);
			}}
		/>
	);
}
