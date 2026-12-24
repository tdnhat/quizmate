import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { APP_ROUTES } from '@/config/app-routes';
import { isApiError } from '@/shared/api/api-error';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { type LoginFormValues, loginSchema } from '../configurations/account.schemas';
import { ACCOUNT_LOGIN_MESSAGES } from '../configurations/messages.const';
import { useLoginMutation } from '../hooks/account.queries';
import { resolveReturnUrl } from '@/shared/auth/return-url.utility';
import { LoginFormView } from '../views/login-form.view';

const LOGIN_FIELDS = ['identifier', 'password'] as const;

export function LoginContainer() {
	const [formError, setFormError] = useState<string | null>(null);
	const [isRateLimited, setIsRateLimited] = useState(false);
	const [retrySeconds, setRetrySeconds] = useState(0);
	const [searchParams] = useSearchParams();
	const location = useLocation();
	const navigate = useNavigate();
	const loginMutation = useLoginMutation();

	const stateFrom = (location.state as { from?: string } | null)?.from ?? null;
	const targetUrl = resolveReturnUrl(searchParams, stateFrom);
	const registerHref = searchParams.toString()
		? `${APP_ROUTES.register}?${searchParams.toString()}`
		: APP_ROUTES.register;

	const form = useForm<LoginFormValues>({
		resolver: zodResolver(loginSchema),
		defaultValues: { identifier: '', password: '' },
		mode: 'onTouched',
	});

	useEffect(() => {
		if (retrySeconds <= 0) return;
		const timer = window.setTimeout(() => {
			if (retrySeconds === 1) {
				setRetrySeconds(0);
				setIsRateLimited(false);
				setFormError(null);
			} else {
				setRetrySeconds(retrySeconds - 1);
			}
		}, 1000);
		return () => window.clearTimeout(timer);
	}, [retrySeconds]);

	const handleSubmit = form.handleSubmit(async (values) => {
		if (retrySeconds > 0) return;
		setFormError(null);
		setIsRateLimited(false);
		setRetrySeconds(0);
		try {
			await loginMutation.mutateAsync(values);
			navigate(targetUrl, { replace: true });
		} catch (error) {
			if (isApiError(error)) {
				if (error.status === 429) {
					const seconds =
						error.retryAfter && error.retryAfter > 0 ? Math.ceil(error.retryAfter) : 0;
					setIsRateLimited(true);
					setRetrySeconds(seconds);
					setFormError(
						ACCOUNT_LOGIN_MESSAGES.rateLimited(seconds > 0 ? seconds : undefined),
					);
					return;
				}
				const mapped = applyApiFormErrors(error, {
					setError: form.setError,
					setFocus: form.setFocus,
					knownFields: LOGIN_FIELDS,
				});
				if (mapped) return;
				if (error.status === 401 || error.status === 400) {
					setFormError(
						error.status === 400 && error.detail
							? error.detail
							: ACCOUNT_LOGIN_MESSAGES.invalidCredentials,
					);
					return;
				}
				setFormError(error.message);
				return;
			}
			setFormError(ACCOUNT_LOGIN_MESSAGES.invalidCredentials);
		}
	});

	return (
		<LoginFormView
			control={form.control}
			isSubmitting={loginMutation.isPending}
			formError={formError}
			isRateLimited={isRateLimited}
			retrySeconds={retrySeconds}
			registerHref={registerHref}
			onSubmit={handleSubmit}
		/>
	);
}

export default LoginContainer;
