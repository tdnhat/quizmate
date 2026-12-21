import { useDevelopmentMode } from '@/shared/hooks/use-development-mode';
import { Link } from 'react-router-dom';
import { hasRole } from '@/shared/auth/permissions';
import { Switch } from '@/shared/ui/switch';
import { Button } from '@/shared/ui/button';
import { UnsavedChangesGuard } from '@/shared/ui/unsaved-changes-guard';
import { useUnsavedChanges } from '@/shared/hooks/use-unsaved-changes';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { APP_ROUTES } from '@/config/app-routes';
import { isApiError } from '@/shared/api/api-error';
import { useSession } from '@/shared/auth/use-session';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { notify } from '@/shared/notify';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { PageHeader } from '@/shared/ui/page-header';
import { ThemeModeControl } from '@/shared/ui/theme-mode-control';
import {
	type ChangePasswordFormValues,
	changePasswordSchema,
	type ProfileFormValues,
	profileSchema,
} from '../configurations/account.schemas';
import { ACCOUNT_SETTINGS_MESSAGES } from '../configurations/messages.const';
import {
	useChangePasswordMutation,
	useDeleteAvatarMutation,
	useUpdateProfileMutation,
	useUploadAvatarMutation,
} from '../hooks/account.queries';
import { PersonaSettings } from './persona-settings.container';
import { PasswordSectionView } from '../views/password-section.view';
import { hasCustomAvatar } from '../utils/avatar.utility';
import { ProfileSectionView } from '../views/profile-section.view';

const PROFILE_FIELDS = ['displayName', 'userName', 'email', 'phoneNumber'] as const;
const PASSWORD_FIELDS = ['currentPassword', 'newPassword', 'confirmPassword'] as const;

export function SettingsContainer() {
	return (
		<UnsavedChangesGuard>
			<SettingsContent />
		</UnsavedChangesGuard>
	);
}

function SettingsContent() {
	const { user } = useSession();
	const [development, setDevelopment] = useDevelopmentMode(user?.id);
	const updateProfileMutation = useUpdateProfileMutation();
	const uploadAvatarMutation = useUploadAvatarMutation();
	const deleteAvatarMutation = useDeleteAvatarMutation();
	const changePasswordMutation = useChangePasswordMutation();

	const profileForm = useForm<ProfileFormValues>({
		resolver: zodResolver(profileSchema),
		defaultValues: {
			displayName: user?.displayName ?? '',
			userName: user?.userName ?? '',
			email: user?.email ?? '',
			phoneNumber: user?.phoneNumber ?? '',
		},
		mode: 'onTouched',
	});

	useEffect(() => {
		if (!user) return;
		profileForm.reset(
			{
				displayName: user.displayName ?? '',
				userName: user.userName ?? '',
				email: user.email ?? '',
				phoneNumber: user.phoneNumber ?? '',
			},
			{ keepDirtyValues: true },
		);
	}, [user, profileForm]);

	const passwordForm = useForm<ChangePasswordFormValues>({
		resolver: zodResolver(changePasswordSchema),
		defaultValues: {
			currentPassword: '',
			newPassword: '',
			confirmPassword: '',
		},
		mode: 'onTouched',
	});

	useUnsavedChanges(profileForm.formState.isDirty || updateProfileMutation.isPending);
	useUnsavedChanges(passwordForm.formState.isDirty || changePasswordMutation.isPending);
	const handleProfileSubmit = profileForm.handleSubmit(async (values) => {
		try {
			await updateProfileMutation.mutateAsync({
				displayName: values.displayName,
				userName: values.userName,
				email: user?.isManagedChild ? null : values.email || null,
				phoneNumber: values.phoneNumber || null,
			});
			profileForm.reset(values);
		} catch (error) {
			if (isApiError(error)) {
				const mapped = applyApiFormErrors(error, {
					setError: profileForm.setError,
					setFocus: profileForm.setFocus,
					knownFields: PROFILE_FIELDS,
					codeFieldMap: {
						DuplicateEmail: 'email',
						DuplicateUserName: 'userName',
					},
				});
				if (mapped) return;
			}
			notify.error(error);
		}
	});

	const handlePasswordSubmit = passwordForm.handleSubmit(async (values) => {
		try {
			await changePasswordMutation.mutateAsync(values);
			passwordForm.reset();
		} catch (error) {
			if (isApiError(error)) {
				const mapped = applyApiFormErrors(error, {
					setError: passwordForm.setError,
					setFocus: passwordForm.setFocus,
					knownFields: PASSWORD_FIELDS,
				});
				if (mapped) return;
			}
			notify.error(error);
		}
	});

	const handleUploadAvatar = (file: File) => {
		uploadAvatarMutation.mutate(file, {
			onError: (error) => notify.error(error),
		});
	};

	const handleDeleteAvatar = () => {
		deleteAvatarMutation.mutate(undefined, {
			onError: (error) => notify.error(error),
		});
	};

	return (
		<div className="page-reading space-y-6">
			<PageHeader
				title={ACCOUNT_SETTINGS_MESSAGES.title}
				subtitle={ACCOUNT_SETTINGS_MESSAGES.subtitle}
				breadcrumbs={[
					{ label: ACCOUNT_SETTINGS_MESSAGES.breadcrumbHome, to: APP_ROUTES.home },
					{ label: ACCOUNT_SETTINGS_MESSAGES.breadcrumbCurrent },
				]}
			/>

			<div className="space-y-6">
				<Card>
					<CardHeader>
						<CardTitle role="heading" aria-level={2}>
							{ACCOUNT_SETTINGS_MESSAGES.profileTitle}
						</CardTitle>
					</CardHeader>
					<CardContent>
						<ProfileSectionView
							control={profileForm.control}
							managed={user?.isManagedChild}
							avatarUrl={user?.avatarUrl ?? ''}
							canRemoveAvatar={hasCustomAvatar(user?.avatarUrl)}
							displayName={user?.displayName || user?.userName || ''}
							isSaving={updateProfileMutation.isPending}
							isAvatarBusy={
								uploadAvatarMutation.isPending || deleteAvatarMutation.isPending
							}
							isDirty={profileForm.formState.isDirty}
							onSubmit={handleProfileSubmit}
							onUploadAvatar={handleUploadAvatar}
							onDeleteAvatar={handleDeleteAvatar}
						/>
					</CardContent>
				</Card>

				{user && <PersonaSettings key={user.id} user={user} />}
				<Card>
					<CardHeader>
						<CardTitle role="heading" aria-level={2}>
							{ACCOUNT_SETTINGS_MESSAGES.securityTitle}
						</CardTitle>
					</CardHeader>
					<CardContent>
						<PasswordSectionView
							control={passwordForm.control}
							isSubmitting={changePasswordMutation.isPending}
							onSubmit={handlePasswordSubmit}
						/>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle role="heading" aria-level={2}>
							{ACCOUNT_SETTINGS_MESSAGES.appearanceTitle}
						</CardTitle>
						<CardDescription>
							{ACCOUNT_SETTINGS_MESSAGES.appearanceDescription}
						</CardDescription>
					</CardHeader>
					<CardContent>
						<ThemeModeControl className="gap-2 rounded-none bg-transparent p-0" />
					</CardContent>
				</Card>
				{hasRole(user, 'Student') && (
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between gap-4">
								<CardTitle role="heading" aria-level={2} id="development-title">
									{ACCOUNT_SETTINGS_MESSAGES.developmentMode}
								</CardTitle>
								<Switch
									checked={development}
									onCheckedChange={setDevelopment}
									aria-labelledby="development-title"
									aria-describedby="development-description"
								/>
							</div>
							<CardDescription id="development-description">
								{ACCOUNT_SETTINGS_MESSAGES.developmentDescription}
							</CardDescription>
						</CardHeader>
						{development && (
							<CardContent>
								<Button variant="outline" asChild>
									<Link to={APP_ROUTES.arcade}>
										{ACCOUNT_SETTINGS_MESSAGES.openArcade}
									</Link>
								</Button>
							</CardContent>
						)}
					</Card>
				)}
			</div>
		</div>
	);
}

export default SettingsContainer;
