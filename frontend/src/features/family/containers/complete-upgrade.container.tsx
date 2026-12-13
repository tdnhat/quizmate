import { useLayoutEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { APP_ROUTES } from '@/config/app-routes';
import { getApiErrorMessage, isApiError } from '@/shared/api/api-error';
import { useSession } from '@/shared/auth/use-session';
import { FormField } from '@/shared/forms/form-field';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { completionSchema, upgradeToken } from '../configurations/family.schema';
import { M } from '../configurations/messages.const';
import { useCompleteUpgrade } from '../hooks/family.queries';

export default function CompleteUpgradeContainer() {
	const location = useLocation();
	const navigate = useNavigate();
	const { isAuthenticated } = useSession();
	const [token, setToken] = useState(() => upgradeToken(location.hash, location.search));
	useLayoutEffect(() => {
		if (location.search || location.hash)
			navigate(APP_ROUTES.completeUpgrade, { replace: true });
	}, [location.hash, location.search, navigate]);
	const [done, setDone] = useState(false);
	const complete = useCompleteUpgrade(token);
	const form = useForm({
		resolver: zodResolver(completionSchema),
		mode: 'onChange',
		defaultValues: { newPassword: '', confirm: '' },
	});
	const submit = form.handleSubmit((v) => {
		if (token && !complete.isPending)
			complete.mutate(v.newPassword, {
				onSuccess: () => {
					setDone(true);
					setToken('');
					complete.reset();
					form.reset();
				},
			});
	});
	return (
		<main className="space-y-5 rounded-lg border border-border-default bg-surface p-5">
			<h1 className="text-xl font-semibold">{M.complete}</h1>
			{done ? (
				<p role="status">{M.done}</p>
			) : !token ? (
				<p role="alert">{M.missing}</p>
			) : (
				<form className="space-y-4" onSubmit={submit}>
					<p>{M.hint}</p>
					{(['newPassword', 'confirm'] as const).map((name) => (
						<FormField
							key={name}
							name={name}
							control={form.control}
							required
							label={M[name]}
						>
							{(field, p) => (
								<Input
									{...field}
									{...p}
									type="password"
									maxLength={128}
									autoComplete="new-password"
								/>
							)}
						</FormField>
					))}
					{complete.error && (
						<p role="alert">
							{isApiError(complete.error) &&
							complete.error.status === 400 &&
							complete.error.message.toLowerCase().includes('token')
								? M.missing
								: getApiErrorMessage(complete.error)}
						</p>
					)}
					<Button type="submit" disabled={complete.isPending || !form.formState.isValid}>
						{M.complete}
					</Button>
				</form>
			)}
			<Link
				className="block underline"
				to={isAuthenticated ? APP_ROUTES.family : APP_ROUTES.login}
			>
				{isAuthenticated ? M.back : M.login}
			</Link>
		</main>
	);
}
