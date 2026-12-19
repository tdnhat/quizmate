import { roleLabel } from '@/lib/language';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { PasswordInput } from '@/shared/ui/password-input';
import { Brand } from '@/shared/ui/brand';
import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { useWatch } from 'react-hook-form';
import { Checkbox } from '@/shared/ui/checkbox';
import type { Persona } from '@/shared/types/enums';
import type { Control } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { FormField } from '@/shared/forms/form-field';
import { AlertCircle, Loader2 } from '@/shared/icons';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import type { RegisterFormValues } from '../configurations/account.schemas';
import { ACCOUNT_REGISTER_MESSAGES } from '../configurations/messages.const';

export interface RegisterFormViewProps {
	control: Control<RegisterFormValues>;
	onChangeRoles: (roles: Persona[]) => void;
	isSubmitting: boolean;
	formError: string | null;
	loginHref: string;
	onSubmit: () => void;
}

export function RegisterFormView({
	control,
	onChangeRoles,
	isSubmitting,
	formError,
	loginHref,
	onSubmit,
}: RegisterFormViewProps) {
	const roles = useWatch({ control, name: 'personas' });
	return (
		<Card role="main" className="min-w-0 border-border-default bg-surface shadow-sm">
			<CardHeader className="space-y-1 text-center">
				<Link to={APP_ROUTES.landing} className="mx-auto mb-2 inline-block">
					<Brand />
				</Link>
				<h1 className="text-2xl font-bold text-text-primary">
					{ACCOUNT_REGISTER_MESSAGES.title}
				</h1>
				<CardDescription className="text-text-secondary">
					{ACCOUNT_REGISTER_MESSAGES.subtitle}
				</CardDescription>
			</CardHeader>

			<form
				onSubmit={(e) => {
					e.preventDefault();
					onSubmit();
				}}
				noValidate
			>
				<CardContent className="min-w-0 space-y-4 max-sm:px-4">
					{formError && (
						<Alert variant="destructive">
							<AlertCircle className="h-4 w-4" aria-hidden="true" />
							<AlertDescription>{formError}</AlertDescription>
						</Alert>
					)}

					<FormField
						control={control}
						name="username"
						label={ACCOUNT_REGISTER_MESSAGES.usernameLabel}
						required
					>
						{(field, fieldProps) => (
							<Input
								className="h-11 text-base"
								{...field}
								{...fieldProps}
								autoComplete="username"
								placeholder={ACCOUNT_REGISTER_MESSAGES.usernamePlaceholder}
								disabled={isSubmitting}
							/>
						)}
					</FormField>

					<FormField
						control={control}
						name="email"
						label={ACCOUNT_REGISTER_MESSAGES.emailLabel}
						required
					>
						{(field, fieldProps) => (
							<Input
								className="h-11 text-base"
								{...field}
								{...fieldProps}
								type="email"
								autoComplete="email"
								placeholder={ACCOUNT_REGISTER_MESSAGES.emailPlaceholder}
								disabled={isSubmitting}
							/>
						)}
					</FormField>

					<FormField
						control={control}
						name="password"
						description={UI_MESSAGES.passwordField.requirements}
						label={ACCOUNT_REGISTER_MESSAGES.passwordLabel}
						required
					>
						{(field, fieldProps) => (
							<PasswordInput
								{...field}
								{...fieldProps}
								autoComplete="new-password"
								placeholder={ACCOUNT_REGISTER_MESSAGES.passwordPlaceholder}
								disabled={isSubmitting}
							/>
						)}
					</FormField>

					<FormField
						control={control}
						name="confirmPassword"
						label={ACCOUNT_REGISTER_MESSAGES.confirmPasswordLabel}
						required
					>
						{(field, fieldProps) => (
							<PasswordInput
								{...field}
								{...fieldProps}
								autoComplete="new-password"
								purpose="confirmation"
								placeholder={ACCOUNT_REGISTER_MESSAGES.confirmPasswordPlaceholder}
								disabled={isSubmitting}
							/>
						)}
					</FormField>
					<fieldset disabled={isSubmitting} className="min-w-0 space-y-2">
						<legend className="text-sm font-medium">
							{ACCOUNT_REGISTER_MESSAGES.roles}
						</legend>
						<p className="text-sm text-text-secondary">
							{ACCOUNT_REGISTER_MESSAGES.roleHint}
						</p>
						<div className="divide-y divide-border-default">
							{(['Student', 'Teacher', 'Parent'] as const).map((role) => (
								<div
									key={role}
									className="flex min-h-11 items-center gap-3 text-sm"
								>
									<Checkbox
										id={'register-' + role}
										aria-label={roleLabel(role)}
										aria-describedby={'register-hint-' + role}
										checked={roles.includes(role)}
										disabled={
											isSubmitting ||
											(roles.length === 1 && roles.includes(role))
										}
										onCheckedChange={(checked) =>
											onChangeRoles(
												checked
													? [...roles, role]
													: roles.filter((p) => p !== role),
											)
										}
									/>
									<label
										className="min-w-0 flex-1 cursor-pointer py-2"
										htmlFor={'register-' + role}
									>
										<span className="font-semibold">{roleLabel(role)}</span>
										<span
											id={'register-hint-' + role}
											className="block text-text-secondary"
										>
											{ACCOUNT_REGISTER_MESSAGES.roleDescriptions[role]}
										</span>
									</label>
								</div>
							))}
						</div>
						{roles.length > 1 && (
							<FormField
								control={control}
								name="defaultPersona"
								label={ACCOUNT_REGISTER_MESSAGES.defaultRole}
							>
								{(field, props) => (
									<SelectField {...field} {...props}>
										{roles.map((role) => (
											<SelectOption key={role} value={role}>
												{roleLabel(role)}
											</SelectOption>
										))}
									</SelectField>
								)}
							</FormField>
						)}
					</fieldset>
				</CardContent>

				<CardFooter className="flex flex-col gap-4 pt-5 max-sm:px-4">
					<Button type="submit" disabled={isSubmitting} className="min-h-11 w-full">
						{isSubmitting && (
							<Loader2
								className="h-4 w-4 motion-safe:animate-spin"
								aria-hidden="true"
							/>
						)}
						{isSubmitting
							? ACCOUNT_REGISTER_MESSAGES.submittingButton
							: ACCOUNT_REGISTER_MESSAGES.submitButton}
					</Button>

					<p className="text-center text-sm text-text-secondary">
						{ACCOUNT_REGISTER_MESSAGES.hasAccountPrompt}{' '}
						<Link to={loginHref} className="font-medium text-brand hover:underline">
							{ACCOUNT_REGISTER_MESSAGES.loginLink}
						</Link>
					</p>
				</CardFooter>
			</form>
		</Card>
	);
}
