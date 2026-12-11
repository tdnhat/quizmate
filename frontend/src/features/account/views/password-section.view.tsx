import type { Control } from 'react-hook-form';
import { FormField } from '@/shared/forms/form-field';
import { Loader2 } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import type { ChangePasswordFormValues } from '../configurations/account.schemas';
import { ACCOUNT_SETTINGS_MESSAGES } from '../configurations/messages.const';

export interface PasswordSectionViewProps {
	control: Control<ChangePasswordFormValues>;
	isSubmitting: boolean;
	onSubmit: () => void;
}

export function PasswordSectionView({
	control,
	isSubmitting,
	onSubmit,
}: PasswordSectionViewProps) {
	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				onSubmit();
			}}
			className="space-y-4"
			noValidate
		>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<FormField
					control={control}
					name="currentPassword"
					label={ACCOUNT_SETTINGS_MESSAGES.currentPasswordLabel}
					required
				>
					{(field, fieldProps) => (
						<Input
							{...field}
							{...fieldProps}
							type="password"
							autoComplete="current-password"
							disabled={isSubmitting}
						/>
					)}
				</FormField>

				<FormField
					control={control}
					name="newPassword"
					label={ACCOUNT_SETTINGS_MESSAGES.newPasswordLabel}
					required
				>
					{(field, fieldProps) => (
						<Input
							{...field}
							{...fieldProps}
							type="password"
							autoComplete="new-password"
							disabled={isSubmitting}
						/>
					)}
				</FormField>

				<FormField
					control={control}
					name="confirmPassword"
					label={ACCOUNT_SETTINGS_MESSAGES.confirmPasswordLabel}
					required
				>
					{(field, fieldProps) => (
						<Input
							{...field}
							{...fieldProps}
							type="password"
							autoComplete="new-password"
							disabled={isSubmitting}
						/>
					)}
				</FormField>
			</div>

			<div className="flex justify-end">
				<Button
					type="submit"
					disabled={isSubmitting}
					className="bg-brand text-brand-foreground hover:bg-brand-hover"
				>
					{isSubmitting && (
						<Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
					)}
					{isSubmitting
						? ACCOUNT_SETTINGS_MESSAGES.changingPasswordButton
						: ACCOUNT_SETTINGS_MESSAGES.changePasswordButton}
				</Button>
			</div>
		</form>
	);
}
