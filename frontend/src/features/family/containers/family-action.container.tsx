import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { getApiErrorMessage, isApiError } from '@/shared/api/api-error';
import { FormField } from '@/shared/forms/form-field';
import { applyApiFormErrors } from '@/shared/forms/use-api-form-errors';
import { notify } from '@/shared/notify';
import { FormDialog } from '@/shared/ui/form-dialog';
import { Input } from '@/shared/ui/input';
import { M } from '../configurations/messages.const';
import { actionSchema, type Action } from '../configurations/family.schema';
import { useFamilyAction } from '../hooks/family.queries';
import type { LinkedChildResponse } from '../models/response/family-link.response';

export type ActionDialog =
	| { kind: 'create' | 'accept'; child?: never }
	| { kind: 'reset' | 'upgrade'; child: LinkedChildResponse };
const fields = {
	accept: ['inviteCode'],
	create: ['displayName', 'username', 'password'],
	reset: ['newPassword'],
	upgrade: ['email'],
} as const;
export function FamilyAction({
	action,
	user,
	close,
}: {
	action: ActionDialog;
	user: number;
	close: () => void;
}) {
	const { kind, child } = action;
	const mutation = useFamilyAction(user, child?.studentId ?? 0);
	const form = useForm<Action>({
		resolver: zodResolver(actionSchema),
		mode: 'onChange',
		defaultValues: {
			kind,
			inviteCode: '',
			displayName: '',
			username: '',
			password: '',
			newPassword: '',
			email: '',
		},
	});
	const submit = form.handleSubmit((v) => {
		if (mutation.isPending) return;
		mutation.mutate(v, {
			onSuccess: () => {
				notify.success(
					{ create: M.created, reset: M.changed, upgrade: M.sent, accept: M.linked }[
						kind
					],
				);
				close();
			},
			onError: (error) => {
				const mapped = applyApiFormErrors(error, {
					setError: form.setError,
					setFocus: form.setFocus,
					knownFields: fields[kind],
				});
				if (mapped) mutation.reset();
			},
		});
	});
	return (
		<FormDialog
			open
			title={M[kind]}
			description={child?.displayName}
			submitText={M[kind]}
			isSubmitting={mutation.isPending}
			submitDisabled={!form.formState.isValid}
			isDirty={form.formState.isDirty}
			onOpenChange={(o) => {
				if (!o) close();
			}}
			onSubmit={submit}
		>
			{fields[kind].map((name) => {
				const password = name === 'password' || name === 'newPassword';
				return (
					<FormField
						key={name}
						name={name}
						control={form.control}
						label={name === 'inviteCode' ? M.code : M[name]}
						required
					>
						{(field, props) => (
							<Input
								{...field}
								{...props}
								disabled={mutation.isPending}
								type={password ? 'password' : name === 'email' ? 'email' : 'text'}
								autoComplete={password ? 'new-password' : 'off'}
								className={
									name === 'inviteCode'
										? 'font-mono uppercase tracking-wider text-center'
										: undefined
								}
								placeholder={name === 'inviteCode' ? 'QM-GD-8492' : undefined}
								maxLength={
									name === 'inviteCode'
										? 16
										: name === 'displayName'
											? 100
											: undefined
								}
							/>
						)}
					</FormField>
				);
			})}
			{mutation.error && (
				<p role="alert">
					{kind === 'accept' &&
					isApiError(mutation.error) &&
					mutation.error.status === 404
						? M.invalidCode
						: getApiErrorMessage(mutation.error)}
				</p>
			)}
		</FormDialog>
	);
}
