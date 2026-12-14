import { useState } from 'react';
import { createMemoryRouter, Link, RouterProvider } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { useUnsavedChanges } from '@/shared/hooks/use-unsaved-changes';
import { UnsavedChangesGuard } from './unsaved-changes-guard';

function Section({ name }: { name: string }) {
	const [dirty, setDirty] = useState(true);
	useUnsavedChanges(dirty);
	return <button onClick={() => setDirty(false)}>Save {name}</button>;
}

function setup() {
	const router = createMemoryRouter([
		{
			path: '/',
			element: (
				<UnsavedChangesGuard>
					<Section name="profile" />
					<Section name="password" />
					<Link to="/next">Continue</Link>
				</UnsavedChangesGuard>
			),
		},
		{ path: '/next', element: <p>Destination</p> },
	]);
	render(<RouterProvider router={router} />);
	return userEvent.setup();
}

it('keeps guarding the second section after the first saves and supports cancel and leave', async () => {
	const user = setup();
	await user.click(screen.getByText('Save profile'));
	await user.click(screen.getByText('Continue'));
	await user.click(await screen.findByText('Keep editing'));
	await user.click(screen.getByText('Continue'));
	await user.click(await screen.findByText('Leave page'));
	expect(await screen.findByText('Destination')).toBeInTheDocument();
});

it('allows navigation once all sections have saved', async () => {
	const user = setup();
	await user.click(screen.getByText('Save profile'));
	await user.click(screen.getByText('Save password'));
	await user.click(screen.getByText('Continue'));
	expect(await screen.findByText('Destination')).toBeInTheDocument();
});
