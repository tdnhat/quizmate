import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { JoinCodeForm } from './join-code-form';
import { UI_MESSAGES } from '../ui-messages.const';

describe('JoinCodeForm', () => {
	it('submits a pasted six character ticket once, including a grouped library code', async () => {
		const user = userEvent.setup();
		const onJoin = vi.fn();
		render(<JoinCodeForm ticket onJoin={onJoin} />);
		await user.click(screen.getByRole('textbox'));
		await user.paste('abc 123');
		expect(onJoin).toHaveBeenCalledTimes(1);
		expect(onJoin).toHaveBeenCalledWith('ABC123');
	});
	it('keeps an invalid ticket editable, then accepts correction with Enter', async () => {
		const user = userEvent.setup();
		const onJoin = vi.fn();
		render(<JoinCodeForm ticket onJoin={onJoin} />);
		const input = screen.getByRole('textbox');
		await user.type(input, 'ab2{Enter}');
		expect(screen.getByRole('alert')).toHaveTextContent(UI_MESSAGES.joinCode.invalid);
		expect(input).toHaveValue('AB2');
		expect(onJoin).not.toHaveBeenCalled();
		await user.type(input, 'c45{Enter}');
		expect(onJoin).toHaveBeenCalledWith('AB2C45');
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});
	it('keeps manual submission on other surfaces', async () => {
		const user = userEvent.setup();
		const onJoin = vi.fn();
		render(<JoinCodeForm compact onJoin={onJoin} />);
		await user.click(screen.getByRole('textbox'));
		await user.paste('abc123');
		expect(onJoin).not.toHaveBeenCalled();
		await user.keyboard('{Enter}');
		expect(onJoin).toHaveBeenCalledWith('abc123');
	});
});
