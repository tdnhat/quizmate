import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AnswerInputView } from './answer-input.view';

const blank = { id: 3, questionType: 'FillInTheBlank', answers: [], matchOptions: [] };

const pair = {
	id: 4,
	answers: [
		{ id: 1, text: 'One' },
		{ id: 2, text: 'Two' },
	],
	matchOptions: ['A', 'B'],
};

it('hides only empty match controls in preview and keeps the normal disabled control elsewhere', () => {
	const props = {
		question: { ...pair, questionType: 'Matching' },
		value: { kind: 'matching' as const, matches: { 1: 'A' } },
		onChange: vi.fn(),
	};
	const { rerender } = render(<AnswerInputView {...props} hideEmptyMatchClear />);
	expect(screen.getByRole('button', { name: 'Clear match for One' })).toBeEnabled();
	expect(screen.queryByRole('button', { name: 'Clear match for Two' })).toBeNull();
	rerender(<AnswerInputView {...props} />);
	expect(screen.getByRole('button', { name: 'Clear match for Two' })).toBeDisabled();
});

it('clears only the requested match and returns focus to the select', async () => {
	const user = userEvent.setup();
	const onChange = vi.fn();
	render(
		<AnswerInputView
			question={{ ...pair, questionType: 'Matching' }}
			value={{ kind: 'matching', matches: { 1: 'A', 2: 'B' } }}
			onChange={onChange}
		/>,
	);
	await user.click(screen.getByRole('button', { name: 'Clear match for One' }));
	expect(onChange).toHaveBeenCalledWith({ kind: 'matching', matches: { 2: 'B' } });
	expect(screen.getAllByRole('combobox')[0]).toHaveFocus();
});

it('moves an answer with the keyboard handle', async () => {
	const user = userEvent.setup();
	const onChange = vi.fn();
	render(
		<AnswerInputView
			question={{ ...pair, questionType: 'Ordering' }}
			value={undefined}
			onChange={onChange}
		/>,
	);
	screen.getByRole('button', { name: 'Reorder One' }).focus();
	await user.keyboard('{ArrowDown}');
	expect(onChange).toHaveBeenCalledWith({ kind: 'ordering', answerIds: [2, 1] });
});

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
