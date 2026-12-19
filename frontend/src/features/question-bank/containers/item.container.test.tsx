import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { BankItem } from './item.container';
import { M } from '../configurations/messages.const';

const save = vi.hoisted(() => vi.fn());
vi.mock('../hooks/question-bank.queries', () => ({
	useItem: () => ({}),
	useBankMutations: () => ({ save: { mutate: save }, remove: {} }),
}));
vi.mock('@/shared/auth/use-session', () => ({ useSession: () => ({}) }));
vi.mock('@/features/curriculum', () => ({
	SubjectPickerContainer: () => null,
	useTopics: () => ({ data: [] }),
}));

it('focuses missing choices on each save and clears the alert on Space', async () => {
	const user = userEvent.setup();
	const router = createMemoryRouter([
		{ path: '/', element: <BankItem id={0} initialSubjectId={1} close={vi.fn()} /> },
	]);
	render(<RouterProvider router={router} />);
	const first = await screen.findByRole('button', { name: 'Correct 1' });
	await user.type(screen.getByRole('textbox', { name: 'Question' }), '1 + 1?');
	const answers = screen.getAllByRole('textbox', { name: 'Answer' });
	await user.type(answers[0]!, '2');
	await user.type(answers[1]!, '3');
	const submit = screen.getByRole('button', { name: M.save });
	for (let i = 0; i < 2; i++) {
		await user.click(submit);
		await waitFor(() => expect(first).toHaveFocus());
		expect(screen.getByRole('alert')).toHaveTextContent(M.chooseCorrect);
		expect(first.closest('fieldset')).toHaveAccessibleDescription(M.chooseCorrect);
	}
	await user.keyboard(' ');
	expect(first).toHaveAttribute('aria-pressed', 'true');
	expect(screen.queryByText(M.chooseCorrect)).not.toBeInTheDocument();
	expect(save).not.toHaveBeenCalled();
});
