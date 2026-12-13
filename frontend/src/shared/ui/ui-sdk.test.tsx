import { createAgent } from '@ui-sdk/react/agent';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { SelectField, SelectOption } from './select-field';
import { Input } from './input';
import { Switch } from './switch';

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
	await user.click(screen.getByRole('combobox', { name: 'Grade' }));
	await user.keyboard('{End}{Enter}');
	expect(change).toHaveBeenCalledWith('2');
});
