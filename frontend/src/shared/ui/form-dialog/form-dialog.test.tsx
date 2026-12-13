import { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Button } from '../button';
import { FormDialog } from './form-dialog';

function Example({ dirty = false }: { dirty?: boolean }) {
	const [open, setOpen] = useState(false);
	return (
		<>
			<Button onClick={() => setOpen(true)}>Edit</Button>
			<FormDialog
				open={open}
				onOpenChange={setOpen}
				title="Edit item"
				description="Change the name"
				isDirty={dirty}
				onSubmit={() => setOpen(false)}
			>
				<input aria-label="Name" />
			</FormDialog>
		</>
	);
}

describe('FormDialog focus', () => {
	it.each(['Escape', 'Cancel', 'Save'])('returns to the opener after %s', async (action) => {
		const user = userEvent.setup();
		render(<Example />);
		const opener = screen.getByRole('button', { name: 'Edit' });
		await user.tab();
		await user.keyboard('{Enter}');
		expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
		if (action === 'Escape') await user.keyboard('{Escape}');
		else await user.click(screen.getByRole('button', { name: action }));
		await waitFor(() => expect(opener).toHaveFocus());
	});

	it('waits for discard confirmation before restoring focus', async () => {
		const user = userEvent.setup();
		render(<Example dirty />);
		const opener = screen.getByRole('button', { name: 'Edit' });
		await user.click(opener);
		await user.keyboard('{Escape}');
		const discard = await screen.findByRole('button', { name: 'Discard' });
		expect(opener).not.toHaveFocus();
		await user.click(discard);
		await waitFor(() => expect(opener).toHaveFocus());
	});
});
