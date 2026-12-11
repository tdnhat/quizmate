import type { Control } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { FormField } from '@/shared/forms/form-field';
import { AlertCircle, Loader2 } from '@/shared/icons';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/shared/ui/card';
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
		<Card className="border-border-default bg-surface shadow-sm">
			<CardHeader className="space-y-1 text-center">
				<Link to={APP_ROUTES.landing} className="mx-auto mb-2 inline-block">
					<img src="/Logo.svg" alt="QuizMate" className="h-8 w-auto" />
				</Link>
				<CardTitle className="text-2xl font-bold text-text-primary">
					{ACCOUNT_LOGIN_MESSAGES.title}
				</CardTitle>
				<CardDescription className="text-text-secondary">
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
				<CardContent className="space-y-4">
					{formError && (
						<Alert variant="destructive">
							<AlertCircle className="h-4 w-4" aria-hidden="true" />
							<AlertDescription>{formError}</AlertDescription>
						</Alert>
					)}

					<FormField
						control={control}
						name="email"
						label={ACCOUNT_LOGIN_MESSAGES.emailLabel}
						required
					>
						{(field, fieldProps) => (
							<Input
								{...field}
								{...fieldProps}
								type="email"
								autoComplete="email"
								placeholder={ACCOUNT_LOGIN_MESSAGES.emailPlaceholder}
								disabled={isSubmitting}
							/>
						)}
					</FormField>

					<FormField
						control={control}
						name="password"
						label={ACCOUNT_LOGIN_MESSAGES.passwordLabel}
						required
					>
						{(field, fieldProps) => (
							<Input
								{...field}
								{...fieldProps}
								type="password"
								autoComplete="current-password"
								placeholder={ACCOUNT_LOGIN_MESSAGES.passwordPlaceholder}
								disabled={isSubmitting}
							/>
						)}
					</FormField>
				</CardContent>

				<CardFooter className="flex flex-col gap-4 pt-2">
					<Button
						type="submit"
						disabled={isSubmitting}
						className="w-full bg-brand text-brand-foreground hover:bg-brand-hover"
					>
						{isSubmitting && (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
						)}
						{isSubmitting
							? ACCOUNT_LOGIN_MESSAGES.submittingButton
							: ACCOUNT_LOGIN_MESSAGES.submitButton}
					</Button>

					<p className="text-center text-sm text-text-secondary">
						{ACCOUNT_LOGIN_MESSAGES.noAccountPrompt}{' '}
						<Link
							to={registerHref}
							className="font-medium text-brand hover:underline"
						>
							{ACCOUNT_LOGIN_MESSAGES.registerLink}
						</Link>
					</p>
				</CardFooter>
			</form>
		</Card>
	);
}
