import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { UI_MESSAGES } from '@/shared/ui/ui-messages.const';
import { familyApi } from '../api/family.api';
import { M } from '../configurations/messages.const';
import FamilyContainer from './family.container';

const session = vi.hoisted(() => ({ id: 8, role: 'Student', isManagedChild: false }));
vi.mock('@/shared/auth/use-session', () => ({ useSession: () => ({ user: session }) }));

afterEach(() => vi.restoreAllMocks());

async function openFamily(managed: boolean, linkType: 'Invited' | 'ManagedChild') {
	session.isManagedChild = managed;
	vi.spyOn(familyApi, 'parents').mockResolvedValue([{
		linkId: 1, parentId: 2, displayName: 'Sam', userName: 'sam', avatarUrl: '',
		linkedAt: null, linkType,
	}]);
	render(
		<QueryClientProvider client={new QueryClient()}>
			<MemoryRouter><FamilyContainer /></MemoryRouter>
		</QueryClientProvider>,
	);
	await screen.findByText('Sam');
}

const menu = { name: UI_MESSAGES.common.actionsFor('Sam') };

it('hides unlink for a managed account even on an invited link', async () => {
	await openFamily(true, 'Invited');
	expect(screen.queryByRole('button', menu)).not.toBeInTheDocument();
});

it('protects a managed link even when the session is not marked managed', async () => {
	await openFamily(false, 'ManagedChild');
	expect(screen.queryByRole('button', menu)).not.toBeInTheDocument();
});

it('asks for confirmation before unlinking an invited parent', async () => {
	const user = userEvent.setup();
	const revoke = vi.spyOn(familyApi, 'revoke').mockResolvedValue(undefined);
	await openFamily(false, 'Invited');
	await user.click(screen.getByRole('button', menu));
	await user.click(await screen.findByRole('menuitem', { name: M.unlink }));
	await screen.findByRole('alertdialog');
	await user.keyboard('{Escape}');
	expect(revoke).not.toHaveBeenCalled();
});
