import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import { IslandAchievements } from './island-achievements.view';

it.each([1, 3, 5, 7])('reports each saved island achievement for mask %i', (mask) => {
	render(<IslandAchievements mask={mask} />);
	const rows = screen.getAllByRole('listitem');
	const labels = M.achievements;
	for (const [index, goal] of [labels.clear, labels.coins, labels.perfect].entries()) {
		const row = within(rows[index]);
		expect(row.getByText(goal)).toBeVisible();
		expect(row.getByText(mask & (1 << index) ? labels.earned : labels.pending)).toBeVisible();
	}
});
