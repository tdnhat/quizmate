import { PasswordInput } from '@/shared/ui/password-input';
import type { Control } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { FormField } from '@/shared/forms/form-field';
import { AlertCircle, Loader2, Lock, User } from '@/shared/icons';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { CardContent, CardDescription, CardFooter, CardHeader } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import type { LoginFormValues } from '../configurations/account.schemas';
import { ACCOUNT_LOGIN_MESSAGES } from '../configurations/messages.const';

export interface LoginFormViewProps {
	control: Control<LoginFormValues>;
	isSubmitting: boolean;
	formError: string | null;
	registerHref: string;
	onSubmit: () => void;
}

export function LoginFormView({
	control,
	isSubmitting,
	formError,
	registerHref,
	onSubmit,
}: LoginFormViewProps) {
	return (
		<div className="space-y-5 p-5 md:p-8">
			<CardHeader className="hidden lg:grid gap-2 px-0">
				<h1 className="type-h1 text-text-default">{ACCOUNT_LOGIN_MESSAGES.title}</h1>
				<CardDescription className="type-body text-text-subtle">
					{ACCOUNT_LOGIN_MESSAGES.subtitle}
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

					<FormField
						control={control}
						name="identifier"
						label={ACCOUNT_LOGIN_MESSAGES.emailLabel}
						required
					>
						{(field, fieldProps) => (
							<div className="relative flex items-center">
								<User
									className="pointer-events-none absolute left-3.5 size-4 text-text-subtle"
									aria-hidden="true"
								/>
								<Input
									className="h-11 pl-11"
									{...field}
									{...fieldProps}
									type="text"
									autoComplete="username"
									placeholder={ACCOUNT_LOGIN_MESSAGES.emailPlaceholder}
									disabled={isSubmitting}
								/>
							</div>
						)}
					</FormField>

					<FormField
						control={control}
						name="password"
						label={ACCOUNT_LOGIN_MESSAGES.passwordLabel}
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
									autoComplete="current-password"
									placeholder={ACCOUNT_LOGIN_MESSAGES.passwordPlaceholder}
									disabled={isSubmitting}
								/>
							</div>
						)}
					</FormField>
				</CardContent>

				<CardFooter className="flex flex-col gap-3 px-0 pt-5">
					<Button type="submit" disabled={isSubmitting} className="min-h-11 w-full">
						{isSubmitting && (
							<Loader2
								className="h-4 w-4 motion-safe:animate-spin"
								aria-hidden="true"
							/>
						)}
						{isSubmitting
							? ACCOUNT_LOGIN_MESSAGES.submittingButton
							: ACCOUNT_LOGIN_MESSAGES.submitButton}
					</Button>

					<div className="flex w-full flex-wrap items-center justify-center gap-1 border-t pt-4">
						<p className="type-small text-text-subtle">
							{ACCOUNT_LOGIN_MESSAGES.noAccountPrompt}
						</p>
						<Link
							to={registerHref}
							className="type-small font-semibold text-brand-default hover:underline"
						>
							<span>{ACCOUNT_LOGIN_MESSAGES.registerLink}</span>
						</Link>
					</div>
				</CardFooter>
			</form>
		</div>
	);
}
