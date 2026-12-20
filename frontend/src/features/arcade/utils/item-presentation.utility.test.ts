import { describe, expect, it } from 'vitest';
import { ARCADE_MESSAGES } from '../configurations/messages.const';
import { isDirectEquationPrompt, resolveArcadeItemCopy } from './item-presentation.utility';

const M = ARCADE_MESSAGES.board;

describe('resolveArcadeItemCopy', () => {
	it.each([
		'16 + 3 = ?',
		'19 - 3 = ?',
		'4 × 5 = ___',
		'12 ÷ 3 =',
		' (2 + 3) × 4 = ? ',
		'−1,5 + 3 = ___',
	])('treats direct equation prompt %s authored as odd as single-choice copy', (prompt) => {
		expect(isDirectEquationPrompt(prompt)).toBe(true);
		expect(resolveArcadeItemCopy({ game: 'odd', prompt })).toEqual({
			gameLabel: M.singleChoiceLabel,
			instruction: M.singleChoiceInstruction,
		});
	});

	it.each([
		'Which number is not prime?',
		'Which equation differs? 2 + 2 = ? or 3 + 1 = ?',
		'Chọn phép tính khác nhóm: 16 + 3 = ?',
		'2 + 2 = ?; 3 + 1 = ?',
		'2 + 2 = ? Which is different?',
		'Tìm số khác nhóm',
		'Chọn mục khác nhóm: 2, 4, 5, 8',
	])('preserves odd-one-out copy for real odd prompt %s', (prompt) => {
		expect(isDirectEquationPrompt(prompt)).toBe(false);
		expect(resolveArcadeItemCopy({ game: 'odd', prompt })).toEqual({
			gameLabel: M.gameNames.odd,
			instruction: M.instructions.odd,
		});
	});

	it.each(['recall', 'build', 'repair'] as const)(
		'keeps native copy for %s even if prompt has an equals sign',
		(game) => {
			expect(resolveArcadeItemCopy({ game, prompt: '16 + 3 = ___' })).toEqual({
				gameLabel: M.gameNames[game],
				instruction: M.instructions[game],
			});
		},
	);
});
