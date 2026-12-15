import { createEvent, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ARCADE_MESSAGES } from '../../configurations/messages.const';
import type {
	ArcadeFeedbackResponse,
	ArcadeGame,
	ArcadeItemResponse,
} from '../../models/response/arcade.response';
import BuildBoard from './build-board.view';
import { boardHeading } from './index';
import OddBoard from './odd-board.view';
import RecallBoard from './recall-board.view';
import RepairBoard from './repair-board.view';

const M = ARCADE_MESSAGES.board;

function turn(
	game: ArcadeGame,
	prompt: string,
	choices: string[],
	slots: number,
	extra: Partial<ArcadeItemResponse> = {},
): ArcadeItemResponse {
	// Display order differs from the content order to prove answers use choice IDs.
	const shown = choices.map((text, id) => ({ id, text })).reverse();
	return {
		position: 0,
		isRetry: false,
		game,
		prompt,
		slots,
		steps: [],
		choices: shown,
		feedback: null,
		...extra,
	};
}

function reviewed(answer: number[], solution: number[]): { feedback: ArcadeFeedbackResponse } {
	const correct = answer.join() === solution.join();
	return { feedback: { position: 0, answer, correct, solution, explanation: '' } };
}

const check = () => screen.getByRole('button', { name: ARCADE_MESSAGES.check });
const tile = (name: string) =>
	within(screen.getByRole('group', { name: M.choices })).getByRole('button', { name });

describe('Recall board', () => {
	const item = turn('recall', 'The capital of Vietnam is ___.', ['Huế', 'Hà Nội', 'Đà Nẵng'], 1);

	it('fills the statement space, replaces it and sends the choice ID', async () => {
		const user = userEvent.setup();
		const onCheck = vi.fn();
		render(<RecallBoard item={item} busy={false} onCheck={onCheck} />);
		expect(boardHeading(item)).toBe(M.completeStatement);
		expect(check()).toBeDisabled();

		await user.click(tile('Huế'));
		expect(screen.getByRole('button', { name: M.filledSpace(1, 'Huế') })).toBeInTheDocument();
		expect(tile('Hà Nội')).toBeDisabled();
		await user.click(screen.getByRole('button', { name: M.filledSpace(1, 'Huế') }));
		await user.click(tile('Hà Nội'));
		await user.click(check());
		expect(onCheck).toHaveBeenCalledWith([1]);
	});

	it('marks each space after checking', () => {
		render(
			<RecallBoard
				item={{ ...item, ...reviewed([0], [1]) }}
				busy={false}
				onCheck={vi.fn()}
			/>,
		);
		expect(
			screen.getByRole('button', {
				name: `${M.filledSpace(1, 'Huế')}, ${M.states.incorrect}`,
			}),
		).toBeDisabled();
		expect(
			screen.queryByRole('button', { name: ARCADE_MESSAGES.check }),
		).not.toBeInTheDocument();
		// The wrong pick is not marked selected in the bank; the unused correct word is named.
		expect(tile('Huế')).not.toHaveAttribute('aria-pressed');
		expect(tile('Huế')).not.toHaveTextContent(M.states.correct);
		expect(tile(`Hà Nội ${M.states.solution}`)).toBeInTheDocument();
	});

	it('distinguishes numeric tiles from spaces and submits 2/3 by keyboard', async () => {
		const user = userEvent.setup();
		const onCheck = vi.fn();
		const fraction = turn('recall', 'Reduce 8/12', ['4', '2', '6', '3'], 2);
		render(<RecallBoard item={fraction} busy={false} onCheck={onCheck} />);
		const second = screen.getByRole('button', { name: M.emptySpace(2) });
		expect(second).toHaveTextContent(M.space(2));
		tile('2').focus();
		await user.keyboard('{Enter}');
		expect(second).toHaveAttribute('aria-pressed', 'true');
		expect(check()).toBeDisabled();
		tile('3').focus();
		await user.keyboard(' ');
		await user.click(check());
		expect(onCheck).toHaveBeenCalledWith([1, 3]);
	});

	it('keeps the submitted answer unchanged while checking', async () => {
		const user = userEvent.setup();
		const onCheck = vi.fn();
		const { rerender } = render(<RecallBoard item={item} busy={false} onCheck={onCheck} />);
		await user.click(tile('Huế'));
		await user.click(check());
		rerender(<RecallBoard item={item} busy onCheck={onCheck} />);
		expect(tile('Huế')).toBeDisabled();
		expect(screen.getByRole('button', { name: M.reset })).toBeDisabled();
		expect(screen.getByRole('button', { name: M.checking })).toBeDisabled();
		rerender(<RecallBoard item={item} busy={false} onCheck={onCheck} />);
		expect(tile('Huế')).toHaveAttribute('aria-pressed', 'true');
		expect(check()).toBeEnabled();
	});

	it('shows a row of spaces when the prompt is a question', () => {
		const question = turn('recall', 'Which city is the capital?', ['Huế', 'Hà Nội'], 1);
		render(<RecallBoard item={question} busy={false} onCheck={vi.fn()} />);
		expect(boardHeading(question)).toBe(question.prompt);
		expect(screen.getByRole('group', { name: M.answer })).toBeInTheDocument();
	});
});

describe('Odd one out board', () => {
	const item = turn('odd', 'Which number is not prime?', ['7', '9', '11'], 1);

	it('allows changing the selection before checking', async () => {
		const user = userEvent.setup();
		const onCheck = vi.fn();
		render(<OddBoard item={item} busy={false} onCheck={onCheck} />);
		await user.click(tile('7'));
		await user.click(tile('9'));
		expect(tile('7')).toHaveAttribute('aria-pressed', 'false');
		await user.click(check());
		expect(onCheck).toHaveBeenCalledWith([1]);
	});

	it('names your answer and the correct answer in words', () => {
		render(
			<OddBoard item={{ ...item, ...reviewed([0], [1]) }} busy={false} onCheck={vi.fn()} />,
		);
		expect(screen.getByRole('button', { name: `7 ${M.states.incorrect}` })).toBeDisabled();
		expect(screen.getByRole('button', { name: `9 ${M.states.solution}` })).toBeInTheDocument();
	});
});

describe('Build it board', () => {
	const item = turn('build', 'Build a sum equal to 5/6.', ['1/2', '+', '1/3', '1/6'], 3);

	it('builds in order with undo, reset and replacement', async () => {
		const user = userEvent.setup();
		const onCheck = vi.fn();
		render(<BuildBoard item={item} busy={false} onCheck={onCheck} />);
		await user.click(tile('1/3'));
		await user.click(tile('+'));
		await user.click(tile('1/6'));
		await user.click(screen.getByRole('button', { name: M.undo }));
		expect(screen.getByRole('button', { name: M.emptySpace(3) })).toBeInTheDocument();
		await user.click(tile('1/2'));
		await user.click(screen.getByRole('button', { name: M.filledSpace(1, '1/3') }));
		await user.click(tile('1/6'));
		expect(screen.getByRole('button', { name: M.filledSpace(1, '1/6') })).toBeInTheDocument();
		await user.click(check());
		expect(onCheck).toHaveBeenCalledWith([3, 1, 0]);
		await user.click(screen.getByRole('button', { name: M.reset }));
		expect(check()).toBeDisabled();
	});

	it('leaves the bank neutral after checking', () => {
		render(
			<BuildBoard
				item={{ ...item, ...reviewed([2, 1, 0], [0, 1, 3]) }}
				busy={false}
				onCheck={vi.fn()}
			/>,
		);
		const bank = within(screen.getByRole('group', { name: M.choices })).getAllByRole('button');
		bank.forEach((b) => expect(b).not.toHaveAttribute('aria-pressed'));
		expect(screen.getByText(M.states.incorrect)).toBeInTheDocument();
	});

	it('accepts a tile dragged onto a space', () => {
		render(<BuildBoard item={item} busy={false} onCheck={vi.fn()} />);
		const data = new Map<string, string>();
		const dataTransfer = {
			setData: (type: string, value: string) => data.set(type, value),
			getData: (type: string) => data.get(type) ?? '',
		};
		fireEvent(tile('1/3'), Object.assign(createEvent.dragStart(tile('1/3')), { dataTransfer }));
		const space = screen.getByRole('button', { name: M.emptySpace(2) });
		fireEvent(space, Object.assign(createEvent.drop(space), { dataTransfer }));
		expect(screen.getByRole('button', { name: M.filledSpace(2, '1/3') })).toBeInTheDocument();
	});
});

describe('Find the mistake board', () => {
	const item = turn('repair', 'Which step needs correcting?', ['3/6 + 2/6', '2/5'], 2, {
		steps: ['1/2 + 1/3', '= 2/5'],
	});

	it('needs a step and a fix, and changing step clears the fix', async () => {
		const user = userEvent.setup();
		const onCheck = vi.fn();
		render(<RepairBoard item={item} busy={false} onCheck={onCheck} />);
		const steps = within(screen.getByRole('group', { name: M.steps }));
		await user.click(steps.getByRole('button', { name: /1\/2 \+ 1\/3/ }));
		await user.click(tile('3/6 + 2/6'));
		expect(check()).toBeEnabled();
		await user.click(steps.getByRole('button', { name: /= 2\/5/ }));
		expect(screen.getByRole('heading', { name: M.replaceStep(2) })).toBeInTheDocument();
		expect(check()).toBeDisabled();
		await user.click(tile('3/6 + 2/6'));
		await user.click(check());
		expect(onCheck).toHaveBeenCalledWith([1, 0]);
	});

	it('marks the step to fix when the learner picked another', () => {
		render(
			<RepairBoard
				item={{ ...item, ...reviewed([0, 0], [1, 0]) }}
				busy={false}
				onCheck={vi.fn()}
			/>,
		);
		const steps = within(screen.getByRole('group', { name: M.steps }));
		expect(
			steps.getByRole('button', { name: new RegExp(M.states.stepToFix) }),
		).toHaveTextContent('= 2/5');
		expect(
			steps.getByRole('button', { name: new RegExp(M.states.incorrect) }),
		).toHaveTextContent('1/2 + 1/3');
		const fixes = within(screen.getByRole('group', { name: M.choices }));
		expect(fixes.queryByText(M.states.correct)).not.toBeInTheDocument();
		expect(fixes.queryByText(M.states.solution)).not.toBeInTheDocument();
	});
});
