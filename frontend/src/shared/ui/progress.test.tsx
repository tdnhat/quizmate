import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Progress } from './progress';

it('distinguishes unknown progress from zero and completion', () => {
	const { rerender } = render(<Progress label="Questions" />);
	const bar = screen.getByRole('progressbar', { name: 'Questions' });
	expect(bar).not.toHaveAttribute('aria-valuenow');
	rerender(<Progress label="Questions" value={0} max={5} />);
	expect(bar).toHaveAttribute('aria-valuenow', '0');
	rerender(<Progress label="Questions" value={5} max={5} />);
	expect(bar).toHaveAttribute('aria-valuenow', '5');
	expect(bar).toHaveAttribute('aria-valuemax', '5');
	rerender(<Progress label="Questions" value={null} />);
	expect(bar).not.toHaveAttribute('aria-valuenow');
});
