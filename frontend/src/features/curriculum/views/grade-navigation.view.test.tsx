import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { GradeNavigationView } from './grade-navigation.view';

it('uses grade IDs independently of labels and lets students reset the grade', async () => {
	const onSelect = vi.fn();
	const user = userEvent.setup();
	render(
		<GradeNavigationView
			grades={[
				{ id: 91, name: 'Grade 6', displayOrder: 6, educationStage: 'LowerSecondary' },
				{ id: 42, name: 'Grade 3', displayOrder: 3, educationStage: 'Primary' },
			]}
			selected={91}
			onSelect={onSelect}
		/>,
	);
	expect(screen.getByRole('button', { name: 'Grade 6' })).toHaveAttribute('aria-pressed', 'true');
	await user.click(screen.getByRole('button', { name: 'Grade 3' }));
	expect(onSelect).toHaveBeenLastCalledWith(42);
	await user.click(screen.getByRole('button', { name: 'All grades' }));
	expect(onSelect).toHaveBeenLastCalledWith(undefined);
});
