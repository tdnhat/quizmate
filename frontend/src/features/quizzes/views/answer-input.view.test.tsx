import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AnswerInputView } from './answer-input.view';

const blank = { id: 3, questionType: 'FillInTheBlank', answers: [], matchOptions: [] };

describe('AnswerInputView fill in the blank', () => {
	it('submits on Enter', async () => {
		const user = userEvent.setup();
		const onSubmit = vi.fn();
		render(
			<AnswerInputView
				question={blank}
				value={{ kind: 'text', text: 'Tokyo' }}
				onChange={() => {}}
				onSubmit={onSubmit}
			/>,
		);

		await user.type(screen.getByRole('textbox'), '{Enter}');

		expect(onSubmit).toHaveBeenCalledTimes(1);
	});

	it('ignores Enter without a submit handler', async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		render(<AnswerInputView question={blank} value={undefined} onChange={onChange} />);

		await user.type(screen.getByRole('textbox'), '{Enter}');

		expect(onChange).not.toHaveBeenCalled();
	});
});

describe('AnswerInputView selected choices', () => {
	it('keeps the answer accessible and exposes selection to assistive technology', async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		render(
			<AnswerInputView
				question={{
					id: 12,
					questionType: 'SingleChoice',
					answers: [
						{ id: 21, text: 'Tokyo' },
						{ id: 22, text: 'Hà Nội' },
					],
					matchOptions: [],
				}}
				value={{ kind: 'choice', answerIds: [21] }}
				onChange={onChange}
			/>,
		);
		expect(screen.getByRole('button', { name: 'Tokyo', pressed: true })).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Hà Nội', pressed: false }));
		expect(onChange).toHaveBeenCalledWith({ kind: 'choice', answerIds: [22] });
	});
});
