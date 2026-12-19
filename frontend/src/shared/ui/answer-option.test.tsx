import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { AnswerOption, ReviewedOption } from './answer-option';

it('keeps a locked selection visible without revealing a verdict', async () => {
	const user = userEvent.setup();
	const onSelect = vi.fn();
	const { rerender } = render(<AnswerOption text="Hà Nội" selected={false} onSelect={onSelect} />);
	await user.tab();
	await user.keyboard(' ');
	expect(onSelect).toHaveBeenCalledTimes(1);

	rerender(<AnswerOption text="Hà Nội" selected disabled onSelect={onSelect} />);
	const option = screen.getByRole('button', { name: 'Hà Nội', pressed: true });
	await user.click(option);
	expect(onSelect).toHaveBeenCalledTimes(1);
	expect(screen.queryByRole('status')).not.toBeInTheDocument();
});

it('distinguishes a wrong selection from the revealed answer without relying on color', () => {
	const labels = { correctLabel: 'Đúng', wrongLabel: 'Sai', selectionLabel: 'Đã chọn' };
	render(
		<>
			<ReviewedOption {...labels} text="1/4" selected correct={false} />
			<ReviewedOption {...labels} text="3/4" selected={false} correct />
		</>,
	);
	expect(screen.getByText('Sai')).toBeInTheDocument();
	expect(screen.getByText('Đã chọn')).toBeVisible();
	expect(screen.getByText('Đúng')).toBeVisible();
	expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
