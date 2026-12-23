import { ShieldCheck } from 'lucide-react';
import { localize as t } from '@/lib/language';
import { useLayoutEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { APP_ROUTES } from '@/config/app-routes';
import { getApiErrorMessage, isApiError } from '@/shared/api/api-error';
import { useSession } from '@/shared/auth/use-session';
import { FormField } from '@/shared/forms/form-field';
import { Button } from '@/shared/ui/button';
import { PasswordInput } from '@/shared/ui/password-input';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';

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
		<section className="space-y-4 p-5 text-center md:p-8">
			<ShieldCheck className="mx-auto size-14 rounded-full bg-brand-subtle p-4 text-brand-default" />
			<h1 className="type-h1">
				{t('Confirm account upgrade', 'Xác nhận nâng cấp tài khoản')}
			</h1>
			{done ? (
				<p role="status">{M.done}</p>
			) : !token ? (
				<p
					role="alert"
					className="rounded-control border border-danger-default bg-danger-subtle p-4 type-small text-danger-hover"
				>
					{M.missing}
				</p>
			) : (
				<form className="space-y-4 text-left" onSubmit={submit}>
					<p>{M.hint}</p>
					{(['newPassword', 'confirm'] as const).map((name) => (
						<FormField
							key={name}
							name={name}
							control={form.control}
							required
							label={M[name]}
							description={
								name === 'newPassword'
									? UI_MESSAGES.passwordField.requirements
									: undefined
							}
						>
							{(field, p) => (
								<PasswordInput
									purpose={name === 'confirm' ? 'confirmation' : 'newPassword'}
									{...field}
									{...p}
									disabled={complete.isPending}
									maxLength={128}
									autoComplete="new-password"
								/>
							)}
						</FormField>
					))}
					{complete.error && (
						<p
							role="alert"
							className="rounded-control border border-danger-default bg-danger-subtle p-4 type-small text-danger-hover"
						>
							{isApiError(complete.error) &&
							complete.error.status === 400 &&
							complete.error.message.toLowerCase().includes('token')
								? M.missing
								: getApiErrorMessage(complete.error)}
						</p>
					)}
					<Button
						className="min-h-11 w-full rounded-control"
						type="submit"
						disabled={complete.isPending || !form.formState.isValid}
					>
						{M.complete}
					</Button>
				</form>
			)}
			<div className="grid gap-2 sm:grid-cols-2">
				<Link
					className="flex min-h-11 items-center justify-center rounded-control border border-border-control text-brand-strong font-semibold"
					to={isAuthenticated ? APP_ROUTES.family : APP_ROUTES.login}
				>
					{isAuthenticated ? M.back : M.login}
				</Link>
				{!isAuthenticated && !done && (
					<Button asChild variant="outline" className="min-h-11 w-full rounded-control">
						<Link
							to={
								APP_ROUTES.login +
								'?returnUrl=' +
								encodeURIComponent(APP_ROUTES.family)
							}
						>
							{M.back}
						</Link>
					</Button>
				)}
			</div>
		</section>
	);
}
