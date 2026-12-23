import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { ArcadeSuggestion } from './arcade-suggestion.container';

const state = vi.hoisted(() => ({
	role: 'Student',
	released: true,
	data: [{ id: 4, name: 'Fractions', challengeCount: 2, activeSessionId: 9 }],
}));
vi.mock('@/shared/auth/use-session', () => ({ useSession: () => ({ user: { id: 1, role: state.role } }) }));
vi.mock('@/shared/hooks/use-development-mode', () => ({ useDevelopmentMode: () => [state.released] }));
vi.mock('../hooks/arcade.queries', () => ({ useArcadeTopics: () => ({ data: state.data }) }));

it.each([
	['Student', true, 4, '/arcade/sessions/9'],
	['Student', true, 7, null],
	['Student', false, 4, null],
	['Teacher', true, 4, null],
] as const)('checks role %s, release %s and topic %i', (role, released, topicId, href) => {
	Object.assign(state, { role, released });
	render(<MemoryRouter><ArcadeSuggestion topicId={topicId} /></MemoryRouter>);
	if (href) {
		expect(screen.getByRole('link')).toHaveAttribute('href', href);
		expect(screen.getByText(/Fractions/)).toBeVisible();
		expect(screen.getByText(/XP/)).toBeVisible();
	} else {
		expect(screen.queryByRole('link')).toBeNull();
	}
});
