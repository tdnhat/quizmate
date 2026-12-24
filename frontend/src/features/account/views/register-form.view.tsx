import { GraduationCap, Presentation, UsersRound } from 'lucide-react';
import { roleLabel } from '@/lib/language';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { PasswordInput } from '@/shared/ui/password-input';
import { useWatch } from 'react-hook-form';
import type { Persona } from '@/shared/types/enums';
import type { Control } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { FormField } from '@/shared/forms/form-field';
import {
	AlertCircle,
	AtSign,
	KeyRound,
	Loader2,
	Lock,
	LogIn,
	Mail,
	UserPlus,
} from '@/shared/icons';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { CardContent, CardDescription, CardFooter, CardHeader } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import type { RegisterFormValues } from '../configurations/account.schemas';
import { ACCOUNT_REGISTER_MESSAGES } from '../configurations/messages.const';

export interface RegisterFormViewProps {
	control: Control<RegisterFormValues>;
	onChangeRole: (role: Persona) => void;
	isSubmitting: boolean;
	formError: string | null;
	loginHref: string;
	onSubmit: () => void;
}

export function RegisterFormView({
	control,
	onChangeRole,
	isSubmitting,
	formError,
	loginHref,
	onSubmit,
}: RegisterFormViewProps) {
	const roles = useWatch({ control, name: 'personas' });
	return (
		<div className="space-y-5 p-5 md:p-8">
			<CardHeader className="hidden lg:grid gap-1.5 px-0">
				<h1 className="type-h1 text-text-default">{ACCOUNT_REGISTER_MESSAGES.title}</h1>
				<CardDescription className="type-body text-text-subtle">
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
				<CardContent className="min-w-0 space-y-4 px-0">
					{formError && (
						<Alert variant="destructive">
							<AlertCircle className="h-4 w-4" aria-hidden="true" />
							<AlertDescription>{formError}</AlertDescription>
						</Alert>
					)}

					<fieldset disabled={isSubmitting} className="min-w-0 space-y-2">
						<legend className="max-md:sr-only text-sm font-semibold text-text-default">
							{ACCOUNT_REGISTER_MESSAGES.roles}
						</legend>
						<p className="sr-only">{ACCOUNT_REGISTER_MESSAGES.roleHint}</p>
						<div className="grid grid-cols-3 gap-2 pt-1">
							{(['Student', 'Teacher', 'Parent'] as const).map((role) => (
								<div
									key={role}
									className={
										'relative flex min-w-0 flex-col items-center gap-1 rounded-control p-2 focus-within:ring-2 focus-within:ring-brand-default text-center text-xs transition-colors ' +
										(roles.includes(role)
											? 'border-2 border-brand-default bg-brand-subtle text-brand-on-subtle'
											: 'border border-border-control bg-surface-default hover:bg-surface-muted')
									}
								>
									<input
										type="radio"
										name="primary-role"
										value={role}
										className="absolute inset-0 size-full cursor-pointer opacity-0!"
										id={'register-' + role}
										aria-label={roleLabel(role)}
										aria-describedby={'register-hint-' + role}
										checked={roles.includes(role)}
										onChange={() => onChangeRole(role)}
									/>
									<label
										className="pointer-events-none flex min-w-0 flex-1 flex-col items-center gap-1"
										htmlFor={'register-' + role}
									>
										{role === 'Student' ? (
											<GraduationCap size={20} />
										) : role === 'Teacher' ? (
											<Presentation size={20} />
										) : (
											<UsersRound size={20} />
										)}
										<span className="font-semibold text-text-default">
											{roleLabel(role)}
										</span>
										<span
											id={'register-hint-' + role}
											className="mt-0.5 hidden md:block type-caption font-normal text-text-subtle"
										>
											{ACCOUNT_REGISTER_MESSAGES.roleDescriptions[role]}
										</span>
									</label>
								</div>
							))}
						</div>
					</fieldset>
					<div className="grid min-w-0 gap-4 sm:grid-cols-2">
						<FormField
							control={control}
							name="username"
							label={ACCOUNT_REGISTER_MESSAGES.usernameLabel}
							required
						>
							{(field, fieldProps) => (
								<div className="relative flex items-center">
									<AtSign
										className="pointer-events-none absolute left-3.5 size-4 text-text-subtle"
										aria-hidden="true"
									/>
									<Input
										className="h-11 pl-11"
										{...field}
										{...fieldProps}
										autoComplete="username"
										placeholder={ACCOUNT_REGISTER_MESSAGES.usernamePlaceholder}
										disabled={isSubmitting}
									/>
								</div>
							)}
						</FormField>

						<FormField
							control={control}
							name="email"
							label={ACCOUNT_REGISTER_MESSAGES.emailLabel}
							required
						>
							{(field, fieldProps) => (
								<div className="relative flex items-center">
									<Mail
										className="pointer-events-none absolute left-3.5 size-4 text-text-subtle"
										aria-hidden="true"
									/>
									<Input
										className="h-11 pl-11"
										{...field}
										{...fieldProps}
										type="email"
										autoComplete="email"
										placeholder={ACCOUNT_REGISTER_MESSAGES.emailPlaceholder}
										disabled={isSubmitting}
									/>
								</div>
							)}
						</FormField>
					</div>
					<div className="grid min-w-0 gap-4 sm:grid-cols-2">
						<FormField
							control={control}
							name="password"
							description={UI_MESSAGES.passwordField.requirements}
							label={ACCOUNT_REGISTER_MESSAGES.passwordLabel}
							required
						>
							{(field, fieldProps) => (
								<div className="relative flex items-center">
									<Lock
										className="pointer-events-none absolute left-3.5 z-10 size-4 text-text-subtle"
										aria-hidden="true"
									/>
									<PasswordInput
										{...field}
										{...fieldProps}
										className="pl-11"
										autoComplete="new-password"
										placeholder={ACCOUNT_REGISTER_MESSAGES.passwordPlaceholder}
										disabled={isSubmitting}
									/>
								</div>
							)}
						</FormField>

						<FormField
							control={control}
							name="confirmPassword"
							label={ACCOUNT_REGISTER_MESSAGES.confirmPasswordLabel}
							required
						>
							{(field, fieldProps) => (
								<div className="relative flex items-center">
									<KeyRound
										className="pointer-events-none absolute left-3.5 z-10 size-4 text-text-subtle"
										aria-hidden="true"
									/>
									<PasswordInput
										{...field}
										{...fieldProps}
										className="pl-11"
										autoComplete="new-password"
										purpose="confirmation"
										placeholder={
											ACCOUNT_REGISTER_MESSAGES.confirmPasswordPlaceholder
										}
										disabled={isSubmitting}
									/>
								</div>
							)}
						</FormField>
					</div>
				</CardContent>

				<CardFooter className="flex flex-col items-stretch gap-3 px-0 pt-5">
					<Button type="submit" disabled={isSubmitting} className="min-h-11 w-full">
						{isSubmitting ? (
							<Loader2
								className="h-4 w-4 motion-safe:animate-spin"
								aria-hidden="true"
							/>
						) : (
							<UserPlus className="size-4 shrink-0" aria-hidden="true" />
						)}
						{isSubmitting
							? ACCOUNT_REGISTER_MESSAGES.submittingButton
							: ACCOUNT_REGISTER_MESSAGES.submitButton}
					</Button>

					<div className="flex w-full flex-wrap items-center justify-center gap-1 border-t pt-4">
						<p className="type-small text-text-subtle">
							{ACCOUNT_REGISTER_MESSAGES.hasAccountPrompt}
						</p>
						<Link
							to={loginHref}
							className="inline-flex items-center gap-1 type-small font-semibold text-brand-default hover:underline"
						>
							<span>{ACCOUNT_REGISTER_MESSAGES.loginLink}</span>
							<LogIn className="size-4 shrink-0" aria-hidden="true" />
						</Link>
					</div>
				</CardFooter>
			</form>
		</div>
	);
}
