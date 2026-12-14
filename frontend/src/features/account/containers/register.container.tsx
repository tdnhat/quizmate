import { PERSONA_VALUES } from '@/shared/types/enums';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { APP_ROUTES } from '@/config/app-routes';
import { getApiErrorMessage, isApiError } from '@/shared/api/api-error';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { type RegisterFormValues, registerSchema } from '../configurations/account.schemas';
import { useRegisterMutation } from '../hooks/account.queries';
import { resolveReturnUrl } from '@/shared/auth/return-url.utility';
import { RegisterFormView } from '../views/register-form.view';

const REGISTER_FIELDS = [
	'username',
	'email',
	'password',
	'confirmPassword',
	'defaultPersona',
] as const;
const REGISTER_CODE_MAP = {
	DuplicateEmail: 'email',
	DuplicateUserName: 'username',
} as const;

export function RegisterContainer() {
	const [formError, setFormError] = useState<string | null>(null);
	const [searchParams] = useSearchParams();
	const navigate = useNavigate();
	const registerMutation = useRegisterMutation();

	const targetUrl = resolveReturnUrl(searchParams);
	const loginHref = searchParams.toString()
		? `${APP_ROUTES.login}?${searchParams.toString()}`
		: APP_ROUTES.login;

	const form = useForm<RegisterFormValues>({
		resolver: zodResolver(registerSchema),
		defaultValues: {
			personas: ['Student'],
			defaultPersona: 'Student',
			username: '',
			email: '',
			password: '',
			confirmPassword: '',
		},
		mode: 'onTouched',
	});

	const handleSubmit = form.handleSubmit(async (values) => {
		setFormError(null);
		try {
			await registerMutation.mutateAsync({
				...values,
				personas: values.personas.map((p) => PERSONA_VALUES[p]),
				defaultPersona: PERSONA_VALUES[values.defaultPersona],
			});
			navigate(targetUrl, { replace: true });
		} catch (error) {
			if (isApiError(error)) {
				const mapped = applyApiFormErrors(error, {
					setError: form.setError,
					setFocus: form.setFocus,
					knownFields: REGISTER_FIELDS,
					codeFieldMap: { ...REGISTER_CODE_MAP },
				});
				if (mapped) return;
				setFormError(error.message);
				return;
			}
			setFormError(getApiErrorMessage(error));
		}
	});

	return (
		<RegisterFormView
			control={form.control}
			onChangeRoles={(roles) => {
				form.setValue('personas', roles, { shouldDirty: true });
				if (!roles.includes(form.getValues('defaultPersona')))
					form.setValue('defaultPersona', roles[0]!, { shouldValidate: true });
			}}
			isSubmitting={registerMutation.isPending}
			formError={formError}
			loginHref={loginHref}
			onSubmit={handleSubmit}
		/>
	);
}

export default RegisterContainer;
