import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { BankItem } from './item.container';
import { M } from '../configurations/messages.const';

const save = vi.hoisted(() => vi.fn());
const useItem = vi.hoisted(() => vi.fn((): { data?: unknown } => ({})));
vi.mock('../hooks/question-bank.queries', () => ({
	useItem,
	useBankMutations: () => ({ save: { mutate: save }, remove: {} }),
}));
vi.mock('@/shared/auth/use-session', () => ({ useSession: () => ({ user: { id: 9 } }) }));
vi.mock('@/features/curriculum', () => ({
	SubjectPickerContainer: () => null,
	subjectLabel: (name: string) => name,
	useTopics: () => ({ data: [] }),
}));

it('starts collapsed when editing an existing bank question and retains the saved points', async () => {
	const user = userEvent.setup();
	useItem.mockReturnValue({ data: {
		id: 14, ownerId: 9, subjectId: 1, subjectName: 'Maths', questionType: 'SingleChoice',
		cognitiveLevel: 'Understand', contentFormat: 'PlainText', text: 'Existing', points: 17,
		topicId: null, timeLimitSeconds: null, tags: [], isPublic: false, version: 1,
		answers: [{ id: 11, text: 'Yes', isCorrect: true }, { id: 12, text: 'No', isCorrect: false }],
	} });
	try {
		const router = createMemoryRouter([{ path: '/', element: <BankItem id={14} close={vi.fn()} /> }]);
		render(<RouterProvider router={router} />);
		await user.click(await screen.findByRole('button', { name: M.edit }));
		const toggle = await screen.findByRole('button', { name: 'Advanced options' });
		expect(toggle).toHaveAttribute('aria-expanded', 'false');
		await user.click(toggle);
		expect(screen.getByDisplayValue('17')).toBeVisible();
		await user.click(toggle);
		await user.click(screen.getByRole('button', { name: M.save }));
		await waitFor(() => expect(save).toHaveBeenCalledWith(
			expect.objectContaining({ input: expect.objectContaining({ points: 17 }) }), expect.anything(),
		));
	} finally {
		useItem.mockReturnValue({});
		save.mockClear();
	}
});

it('focuses a duplicate option when saving and clears its message on correction', async () => {
	const user = userEvent.setup();
	const router = createMemoryRouter([{ path: '/', element: <BankItem id={0} initialSubjectId={1} close={vi.fn()} /> }]);
	render(<RouterProvider router={router} />);
	await user.type(await screen.findByRole('textbox', { name: 'Question' }), 'Example?');
	await user.type(screen.getByRole('textbox', { name: 'Option A' }), 'Same');
	const second = screen.getByRole('textbox', { name: 'Option B' });
	await user.type(second, 'same');
	await user.click(screen.getByRole('radio', { name: 'Correct option A' }));
	await user.click(screen.getByRole('button', { name: M.save }));
	await waitFor(() => expect(second).toHaveFocus());
	expect(second).toHaveAccessibleDescription(/Two answers say/);
	await user.type(second, ' edit');
	expect(second).not.toHaveAttribute('aria-invalid');
	expect(save).not.toHaveBeenCalled();
});

it('focuses missing choices on each save and clears the alert on Space', async () => {
	const user = userEvent.setup();
	const router = createMemoryRouter([
		{ path: '/', element: <BankItem id={0} initialSubjectId={1} close={vi.fn()} /> },
	]);
	render(<RouterProvider router={router} />);
	const first = await screen.findByRole('radio', { name: 'Correct option A' });
	await user.type(screen.getByRole('textbox', { name: 'Question' }), '1 + 1?');
	const answers = screen.getAllByRole('textbox', { name: /^Option [AB]$/ });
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
	expect(first).toBeChecked();
	expect(screen.queryByText(M.chooseCorrect)).not.toBeInTheDocument();
	expect(save).not.toHaveBeenCalled();
});
