import { buttonVariants } from '@/shared/ui/button-variants';
import { FileInput, FileInputTrigger } from '@ui-sdk/react/file-input';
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
	userName?: string;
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
	userName,
	isSaving,
	isAvatarBusy,
	isDirty,
	onSubmit,
	onUploadAvatar,
	onDeleteAvatar,
}: ProfileSectionViewProps) {
	const initial = (displayName || 'U').charAt(0).toUpperCase();

	return (
		<div className="space-y-5">
			<div className="grid grid-cols-[auto_1fr] sm:flex sm:flex-wrap items-center gap-2 sm:gap-4 border-b border-border-default pb-5">
				<Avatar className="row-span-2 h-16 w-16 border border-border-default">
					<AvatarImage src={avatarUrl || undefined} alt={displayName} />
					<AvatarFallback className="bg-brand-strong text-lg font-bold text-white">
						{initial || <User className="h-6 w-6" aria-hidden="true" />}
					</AvatarFallback>
				</Avatar>

				<div className="min-w-0 flex-1 basis-28">
					<p className="text-lg font-semibold wrap-anywhere">{displayName}</p>
					{userName && (
						<p className="font-mono type-caption text-text-secondary wrap-anywhere">
							@{userName}
						</p>
					)}
				</div>
				<div className="min-w-0 space-y-1.5">
					<Label className="sr-only">{ACCOUNT_SETTINGS_MESSAGES.avatarLabel}</Label>
					<div className="flex flex-wrap items-center gap-2">
						<FileInput
							aria-label={ACCOUNT_SETTINGS_MESSAGES.avatarLabel}
							accept="image/*"
							disabled={isAvatarBusy}
							value={[]}
							onValueChange={([file]) => {
								if (file) onUploadAvatar(file);
							}}
						>
							<FileInputTrigger
								className={buttonVariants({
									variant: 'outline',
									size: 'sm',
									className: 'min-h-10',
								})}
							>
								{isAvatarBusy ? (
									<Loader2
										className="mr-1.5 h-3.5 w-3.5 motion-safe:animate-spin"
										aria-hidden="true"
									/>
								) : (
									<Upload className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
								)}
								{ACCOUNT_SETTINGS_MESSAGES.uploadAvatarButton}
							</FileInputTrigger>
						</FileInput>
						{canRemoveAvatar && (
							<Button
								type="button"
								variant="secondary"
								size="sm"
								disabled={isAvatarBusy}
								onClick={onDeleteAvatar}
								className="min-h-10 border border-danger rounded-control text-danger hover:text-danger-hover"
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
							<Input
								{...field}
								{...fieldProps}
								className="font-mono"
								disabled={isSaving}
							/>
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
								className="font-mono"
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
						className="min-h-11 w-full sm:w-auto"
					>
						{isSaving && (
							<Loader2
								className="mr-2 h-4 w-4 motion-safe:animate-spin"
								aria-hidden="true"
							/>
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
