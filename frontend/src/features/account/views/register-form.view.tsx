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
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from '@/shared/ui/card';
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
		<Card className="border-border-default bg-surface shadow-sm">
			<CardHeader className="space-y-1 text-center">
				<Link to={APP_ROUTES.landing} className="mx-auto mb-2 inline-block">
					<img src="/Logo.svg" alt="QuizMate" className="h-8 w-auto" />
				</Link>
				<CardTitle className="text-2xl font-bold text-text-primary">
					{ACCOUNT_REGISTER_MESSAGES.title}
				</CardTitle>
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
				<CardContent className="space-y-4">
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
						label={ACCOUNT_REGISTER_MESSAGES.passwordLabel}
						required
					>
						{(field, fieldProps) => (
							<Input
								{...field}
								{...fieldProps}
								type="password"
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
							<Input
								{...field}
								{...fieldProps}
								type="password"
								autoComplete="new-password"
								placeholder={ACCOUNT_REGISTER_MESSAGES.confirmPasswordPlaceholder}
								disabled={isSubmitting}
							/>
						)}
					</FormField>
					<fieldset disabled={isSubmitting} className="space-y-2">
						<legend className="text-sm font-medium">
							{ACCOUNT_REGISTER_MESSAGES.roles}
						</legend>
						<div className="flex flex-wrap gap-4">
							{(['Student', 'Teacher', 'Parent'] as const).map((role) => (
								<div key={role} className="flex items-center gap-2 py-1 text-sm">
									<Checkbox
										id={'register-' + role}
										aria-label={role}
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
									<label htmlFor={'register-' + role}>{role}</label>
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
												{role}
											</SelectOption>
										))}
									</SelectField>
								)}
							</FormField>
						)}
					</fieldset>
				</CardContent>

				<CardFooter className="flex flex-col gap-4 pt-5">
					<Button
						type="submit"
						disabled={isSubmitting}
						className="w-full bg-brand text-brand-foreground hover:bg-brand-hover"
					>
						{isSubmitting && (
							<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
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
