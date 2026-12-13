import { type ChangeEvent, useRef } from 'react';
import type { Control } from 'react-hook-form';
import { FormField } from '@/shared/forms/form-field';
import { Loader2, Trash2, Upload, User } from '@/shared/icons';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import type { ProfileFormValues } from '../configurations/account.schemas';
import { ACCOUNT_SETTINGS_MESSAGES } from '../configurations/messages.const';

export interface ProfileSectionViewProps {
	control: Control<ProfileFormValues>;
	avatarUrl: string;
	/** False for the generated default avatar, which the backend will not delete. */
	managed?: boolean;
	canRemoveAvatar: boolean;
	displayName: string;
	isSaving: boolean;
	isAvatarBusy: boolean;
	isDirty: boolean;
	onSubmit: () => void;
	onUploadAvatar: (file: File) => void;
	onDeleteAvatar: () => void;
}

export function ProfileSectionView({
	control,
	avatarUrl,
	managed,
	canRemoveAvatar,
	displayName,
	isSaving,
	isAvatarBusy,
	isDirty,
	onSubmit,
	onUploadAvatar,
	onDeleteAvatar,
}: ProfileSectionViewProps) {
	const fileInputRef = useRef<HTMLInputElement>(null);
	const initial = (displayName || 'U').charAt(0).toUpperCase();

	const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (file) {
			onUploadAvatar(file);
		}
		event.target.value = '';
	};

	return (
		<div className="space-y-6">
			<div className="flex flex-wrap items-center gap-4">
				<Avatar className="h-16 w-16 border border-border-default">
					<AvatarImage src={avatarUrl || undefined} alt={displayName} />
					<AvatarFallback className="bg-brand-subtle text-lg font-semibold text-brand">
						{initial || <User className="h-6 w-6" aria-hidden="true" />}
					</AvatarFallback>
				</Avatar>

				<div className="space-y-1.5">
					<Label>{ACCOUNT_SETTINGS_MESSAGES.avatarLabel}</Label>
					<div className="flex items-center gap-2">
						<input
							ref={fileInputRef}
							type="file"
							accept="image/*"
							className="hidden"
							onChange={handleFileChange}
						/>
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={isAvatarBusy}
							onClick={() => fileInputRef.current?.click()}
						>
							{isAvatarBusy ? (
								<Loader2
									className="mr-1.5 h-3.5 w-3.5 animate-spin"
									aria-hidden="true"
								/>
							) : (
								<Upload className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
							)}
							{ACCOUNT_SETTINGS_MESSAGES.uploadAvatarButton}
						</Button>
						{canRemoveAvatar && (
							<Button
								type="button"
								variant="ghost"
								size="sm"
								disabled={isAvatarBusy}
								onClick={onDeleteAvatar}
								className="text-danger hover:text-danger-hover"
							>
								<Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
								{ACCOUNT_SETTINGS_MESSAGES.removeAvatarButton}
							</Button>
						)}
					</div>
				</div>
			</div>

			<form
				onSubmit={(e) => {
					e.preventDefault();
					onSubmit();
				}}
				className="space-y-4"
				noValidate
			>
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<FormField
						control={control}
						name="displayName"
						label={ACCOUNT_SETTINGS_MESSAGES.displayNameLabel}
						required
					>
						{(field, fieldProps) => (
							<Input
								{...field}
								{...fieldProps}
								placeholder={ACCOUNT_SETTINGS_MESSAGES.displayNamePlaceholder}
								disabled={isSaving}
							/>
						)}
					</FormField>

					<FormField
						control={control}
						name="userName"
						label={ACCOUNT_SETTINGS_MESSAGES.usernameLabel}
						required
					>
						{(field, fieldProps) => (
							<Input {...field} {...fieldProps} disabled={isSaving} />
						)}
					</FormField>

					<FormField
						control={control}
						name="email"
						label={ACCOUNT_SETTINGS_MESSAGES.emailLabel}
					>
						{(field, fieldProps) => (
							<Input
								{...field}
								{...fieldProps}
								type="email"
								disabled={managed || isSaving}
							/>
						)}
					</FormField>

					<FormField
						control={control}
						name="phoneNumber"
						label={ACCOUNT_SETTINGS_MESSAGES.phoneLabel}
					>
						{(field, fieldProps) => (
							<Input
								{...field}
								{...fieldProps}
								placeholder={ACCOUNT_SETTINGS_MESSAGES.phonePlaceholder}
								disabled={isSaving}
							/>
						)}
					</FormField>
				</div>

				<div className="flex justify-end">
					<Button
						type="submit"
						disabled={isSaving || !isDirty}
						className="bg-brand text-brand-foreground hover:bg-brand-hover"
					>
						{isSaving && (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
						)}
						{isSaving
							? ACCOUNT_SETTINGS_MESSAGES.savingProfileButton
							: ACCOUNT_SETTINGS_MESSAGES.saveProfileButton}
					</Button>
				</div>
			</form>
		</div>
	);
}
