import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { LanguageControl } from './language-control';
import { saveLanguage } from '@/lib/language';
import { notify } from '@/shared/notify/notify';

vi.mock('@/lib/language', async (original) => ({
	...(await original<typeof import('@/lib/language')>()),
	language: 'en',
	isVietnamese: false,
	localize: (english: string) => english,
	saveLanguage: vi.fn(),
}));
vi.mock('@/shared/notify/notify', () => ({ notify: { error: vi.fn() } }));

it('keeps the current language on cancellation or a blocked storage write', async () => {
	const user = userEvent.setup();
	render(<LanguageControl />);
	const selector = screen.getByRole('combobox', { name: 'Language' });
	expect(selector.querySelector('img')).toHaveAttribute('src', '/flags/gb.svg');
	await user.click(selector);
	const vietnamese = await screen.findByRole('option', { name: 'Tiếng Việt' });
	expect(vietnamese.querySelector('img')).toHaveAttribute('src', '/flags/vn.svg');
	expect(screen.getByRole('option', { name: 'English' })).toHaveAttribute(
		'aria-selected',
		'true',
	);
	await user.click(vietnamese);
	await user.click(screen.getByRole('button', { name: 'Cancel' }));
	expect(saveLanguage).not.toHaveBeenCalled();
	expect(selector).toHaveTextContent('English');
	vi.mocked(saveLanguage).mockImplementationOnce(() => {
		throw new Error('Blocked');
	});
	await user.click(selector);
	await user.click(await screen.findByRole('option', { name: 'Tiếng Việt' }));
	await user.click(screen.getByRole('button', { name: 'Tiếng Việt' }));
	expect(saveLanguage).toHaveBeenCalledWith('vi');
	expect(notify.error).toHaveBeenCalled();
	expect(selector).toHaveTextContent('English');
});
