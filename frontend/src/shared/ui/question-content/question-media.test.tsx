import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { QuestionMedia } from './index';
import { UI_MESSAGES } from '../ui-messages.const';

it('retries a failed image and resets the error for a different question image', async () => {
	const user = userEvent.setup();
	const question = { text: 'River', imageUrl: '/river.webp', audioUrl: null };
	const { rerender } = render(<QuestionMedia question={question} />);
	fireEvent.error(screen.getByRole('img'));
	expect(screen.getByRole('status')).toHaveTextContent(UI_MESSAGES.imageUnavailable);
	await user.click(screen.getByRole('button', { name: UI_MESSAGES.common.retry }));
	expect(screen.getByRole('img')).toHaveAttribute('src', question.imageUrl);
	fireEvent.error(screen.getByRole('img'));
	rerender(<QuestionMedia question={{ ...question, imageUrl: '/lake.webp' }} />);
	expect(screen.getByRole('img')).toHaveAttribute('src', '/lake.webp');
});
