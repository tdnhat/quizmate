export type Mechanic = 'collect' | 'push' | 'deliver' | 'path' | 'sequence';
type Rule = 'odd' | 'even' | 'prime' | 'three' | 'five' | 'six';
export const rules: Record<Rule, [string, string, (n: number) => boolean]> = {
	odd: ['số lẻ', 'Chữ số cuối là 1, 3, 5, 7 hoặc 9.', (n) => n % 2 === 1],
	even: ['số chẵn', 'Chữ số cuối là 0, 2, 4, 6 hoặc 8.', (n) => n % 2 === 0],
	prime: [
		'số nguyên tố',
		'Số lớn hơn 1 chỉ có hai ước dương là 1 và chính nó.',
		(n) => {
			if (n < 2) return false;
			for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
			return true;
		},
	],
	three: ['số chia hết cho 3', 'Cộng các chữ số. Tổng phải chia hết cho 3.', (n) => n % 3 === 0],
	five: ['số chia hết cho 5', 'Chữ số cuối là 0 hoặc 5.', (n) => n % 5 === 0],
	six: [
		'số chia hết cho 6',
		'Tìm số chẵn có tổng các chữ số chia hết cho 3.',
		(n) => n % 6 === 0,
	],
};
export interface Puzzle {
	kind: Mechanic;
	rule: Rule;
	values: number[];
}
function puzzle(kind: Mechanic, rule: Rule, ...values: number[]): Puzzle {
	return { kind, rule, values };
}
export function solution(p: Puzzle) {
	return p.values.filter(rules[p.rule][2]).sort((a, b) => a - b);
}
export const levels = [
	{
		name: 'Bãi biển thất lạc',
		puzzles: [
			puzzle('collect', 'even', 2, 7, 5, 8),
			puzzle('collect', 'odd', 12, 9, 17, 20),
			puzzle('sequence', 'even', 24, 15, 8, 31),
		],
	},
	{
		name: 'Rừng đá cổ đại',
		puzzles: [
			puzzle('push', 'three', 14, 12, 21, 8),
			puzzle('push', 'five', 25, 36, 12, 40),
			puzzle('sequence', 'three', 27, 20, 15, 11),
		],
	},
	{
		name: 'Đầm lầy bí ẩn',
		puzzles: [
			puzzle('deliver', 'prime', 1, 5, 9, 7),
			puzzle('path', 'prime', 15, 17, 21, 27),
			puzzle('deliver', 'prime', 23, 25, 19, 33),
		],
	},
	{
		name: 'Hang động bóng tối',
		puzzles: [
			puzzle('path', 'six', 15, 22, 30, 27),
			puzzle('deliver', 'three', 32, 36, 51, 53),
			puzzle('sequence', 'prime', 31, 21, 27, 13),
		],
	},
	{
		name: 'Đền kho báu',
		puzzles: [
			puzzle('push', 'six', 42, 39, 26, 54),
			puzzle('path', 'prime', 49, 51, 57, 53),
			puzzle('sequence', 'five', 65, 51, 35, 80),
		],
	},
];
