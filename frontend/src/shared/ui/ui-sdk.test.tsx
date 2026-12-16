import { createAgent } from '@ui-sdk/react/agent';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { SelectField, SelectOption } from './select-field';
import { Input } from './input';
import { Switch } from './switch';
import { Button } from './button';

it('distinguishes a missing selection from an explicit empty-string option', async () => {
	const change = vi.fn();
	const field = (value: string | null) => (
		<SelectField
			aria-label="Curriculum"
			placeholder="Choose curriculum"
			value={value}
			onChange={change}
		>
			<SelectOption value="">All curricula</SelectOption>
			<SelectOption value={1}>Science</SelectOption>
		</SelectField>
	);
	const { rerender } = render(field(null));
	const trigger = screen.getByRole('combobox', { name: 'Curriculum' });
	expect(trigger).toHaveTextContent('Choose curriculum');
	rerender(field(''));
	expect(trigger).toHaveTextContent('All curricula');
	rerender(field('1'));
	expect(trigger).toHaveTextContent('Science');
	rerender(field(null));
	expect(trigger).toHaveTextContent('Choose curriculum');
	expect(change).not.toHaveBeenCalled();
});

it('retains the button name and blocks duplicate clicks while saving', async () => {
	const user = userEvent.setup();
	const save = vi.fn();
	const { rerender } = render(
		<Button loading onClick={save}>
			Save
		</Button>,
	);
	const button = screen.getByRole('button', { name: 'Save' });
	expect(button).toHaveAttribute('aria-busy', 'true');
	await user.click(button);
	expect(save).not.toHaveBeenCalled();
	rerender(
		<Button loading={false} onClick={save}>
			Save
		</Button>,
	);
	await user.click(button);
	expect(save).toHaveBeenCalledTimes(1);
});

it('exposes named settings to the SDK agent', async () => {
	const agent = createAgent();
	render(
		<>
			<Input aria-label="Title" />
			<Switch aria-label="Publish" />
		</>,
	);
	const labels = agent.snapshot().map((entry) => entry.label);
	expect(labels).toEqual(expect.arrayContaining(['Title', 'Publish']));
	const result = await agent.act({
		steps: [{ ref: 'Title', action: 'setValue', args: ['Algebra'] }],
	});
	expect(result.ok).toBe(true);
	expect(screen.getByLabelText('Title')).toHaveValue('Algebra');
});
it('selects numeric options by keyboard and skips disabled options', async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	render(
		<SelectField aria-label="Grade" value={0} onChange={change}>
			<SelectOption value={0}>Any</SelectOption>
			<SelectOption value={1} disabled>
				One
			</SelectOption>
			<SelectOption value={2}>Two</SelectOption>
		</SelectField>,
	);
	await user.tab();
	expect(screen.getByRole('combobox', { name: 'Grade' })).toHaveFocus();
	await user.keyboard('{Enter}');
	const any = await screen.findByRole('option', { name: 'Any' });
	const two = await screen.findByRole('option', { name: 'Two' });
	await waitFor(() => expect(any).toHaveAttribute('data-highlighted'));
	await user.keyboard('{ArrowDown}');
	await waitFor(() => expect(two).toHaveAttribute('data-highlighted'));
	await user.keyboard('{Enter}');
	await waitFor(() => expect(change).toHaveBeenCalledWith('2'));
	expect(change).toHaveBeenCalledTimes(1);
});
