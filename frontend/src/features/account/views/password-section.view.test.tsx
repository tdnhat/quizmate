import { zodResolver } from '@hookform/resolvers/zod';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { expect, it, vi } from 'vitest';
import { changePasswordSchema, type ChangePasswordFormValues } from '../configurations/account.schemas';
import { ACCOUNT_SETTINGS_MESSAGES as M } from '../configurations/messages.const';
import { PasswordSectionView } from './password-section.view';

it('distinguishes empty, mismatched and short passwords before submitting settings', async () => {
	const submit = vi.fn();
	function SettingsForm() {
		const form = useForm<ChangePasswordFormValues>({
			resolver: zodResolver(changePasswordSchema),
			defaultValues: { currentPassword: 'current-test', newPassword: 'new-test', confirmPassword: '' },
			mode: 'onTouched',
		});
		return <PasswordSectionView control={form.control} isSubmitting={false} onSubmit={form.handleSubmit(submit)} />;
	}
	const user = userEvent.setup();
	render(<SettingsForm />);
	const button = screen.getByRole('button', { name: M.changePasswordButton });
	const confirm = screen.getByLabelText(M.confirmPasswordLabel, { exact: false });
	const password = screen.getByLabelText(M.newPasswordLabel, { exact: false, selector: 'input[name="newPassword"]' });
	await user.click(button);
	expect(await screen.findByText(M.validation.confirmPasswordRequired)).toBeVisible();
	expect(screen.queryByText(M.validation.newPasswordMin)).toBeNull();
	expect(screen.queryByText(M.validation.passwordsMismatch)).toBeNull();
	await user.type(confirm, 'different');
	await user.click(button);
	expect(await screen.findByText(M.validation.passwordsMismatch)).toBeVisible();
	await user.clear(password);
	await user.type(password, 'short');
	await user.click(button);
	expect(await screen.findByText(M.validation.newPasswordMin)).toBeVisible();
	expect(password).toHaveAttribute('aria-invalid', 'true');
	expect(submit).not.toHaveBeenCalled();
	await user.type(password, '-test');
	await user.clear(confirm);
	await user.type(confirm, 'short-test');
	await user.click(button);
	expect(submit).toHaveBeenCalledTimes(1);
});
