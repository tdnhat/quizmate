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
export function objective(p: Puzzle) {
	const verb = {
		collect: 'Nhặt',
		push: 'Đẩy lên bệ',
		deliver: 'Mang tới bàn thờ',
		path: 'Đi qua cầu mang',
		sequence: 'Chạm từ bé đến lớn',
	}[p.kind];
	return verb + ' ' + solution(p).length + ' ' + rules[p.rule][0];
}
export const forestSites = [
	{ name: 'Vườn đá', x: 6, y: 15, gateX: 20, gateY: 15, horizontal: false },
	{ name: 'Thung lũng', x: 25, y: 15, gateX: 15, gateY: 9, horizontal: true },
	{ name: 'Đền rêu', x: 15, y: 5, gateX: 8, gateY: 5, horizontal: false },
] as const;
export const levels = [
	{
		name: 'Bãi biển thất lạc',
		ground: '#ffdc94',
		water: '#17bbb9',
		tree: 0,
		skill: 'Dùng WASD hoặc cần ảo để đi. Giữ Shift để chạy. Đến gần viên ngọc rồi nhấn E hoặc chạm nút nhặt.',
		puzzles: [
			puzzle('collect', 'even', 2, 7, 5, 8),
			puzzle('collect', 'odd', 12, 9, 17, 20),
			puzzle('sequence', 'even', 24, 15, 8, 31),
		],
	},
	{
		name: 'Rừng đá cổ đại',
		ground: '#9fd367',
		water: '#228f84',
		tree: 1,
		skill: 'Đẩy đá lên bệ bằng E. Nhấn lại để kéo về. Khi hai bệ sáng, kích hoạt cột đá ở giữa.',
		puzzles: [
			puzzle('push', 'three', 14, 12, 21, 8),
			puzzle('push', 'five', 25, 36, 12, 40),
			puzzle('sequence', 'three', 27, 20, 15, 11),
		],
	},
	{
		name: 'Đầm lầy bí ẩn',
		ground: '#91bf85',
		water: '#367978',
		tree: 2,
		skill: 'Nhặt từng tinh thể, mang đến bàn thờ đá rồi đặt xuống. Tránh cua đỏ và vùng nước sâu.',
		puzzles: [
			puzzle('deliver', 'prime', 1, 5, 9, 7),
			puzzle('path', 'prime', 15, 17, 21, 27),
			puzzle('deliver', 'prime', 23, 25, 19, 33),
		],
	},
	{
		name: 'Hang động bóng tối',
		ground: '#9285b0',
		water: '#383464',
		tree: 3,
		skill: 'Nhấn Space để lướt khi di chuyển. Né vùng đỏ khi bẫy sáng. Nấp sau đá để cắt tầm nhìn của dơi.',
		puzzles: [
			puzzle('path', 'six', 15, 22, 30, 27),
			puzzle('deliver', 'three', 32, 36, 51, 53),
			puzzle('sequence', 'prime', 31, 21, 27, 13),
		],
	},
	{
		name: 'Đền kho báu',
		ground: '#debc80',
		water: '#276e73',
		tree: 4,
		skill: 'Ba phong ấn cuối cùng đang chờ. Hãy dùng các kỹ năng đã học và tìm nơi chôn kho báu.',
		puzzles: [
			puzzle('push', 'six', 42, 39, 26, 54),
			puzzle('path', 'prime', 49, 51, 57, 53),
			puzzle('sequence', 'five', 65, 51, 35, 80),
		],
	},
];
export type Options = {
	music: number;
	sfx: number;
	ambient: number;
	mute: boolean;
	motion: boolean;
	shake: boolean;
};
export const defaults: Options = {
	music: 40,
	sfx: 65,
	ambient: 30,
	mute: false,
	motion: true,
	shake: true,
};
export interface Run {
	level: number;
	stage: number;
	solved?: number[] | null;
	misses: number[];
	coins: number[];
}
export const start = (level: number): Run => ({ level, stage: 0, misses: [0, 0, 0], coins: [] });
export function checkpointLabel(run?: Pick<Run, 'level' | 'stage' | 'solved'> | null) {
	if (!run) return 'Không có lượt đang chơi';
	const solved = run.solved?.length ?? run.stage;
	return `Đảo ${run.level + 1} · Đã giải ${solved}/3 thử thách`;
}
export interface Save {
	options: Options;
	stars: number[];
	coins: number[][];
	run?: Run;
	ended: boolean;
}
export const fresh = (): Save => ({
	options: { ...defaults },
	stars: levels.map(() => 0),
	coins: levels.map(() => []),
	ended: false,
});
export function islandSaveKey(id: number | string, mode: 'campaign' | 'dev'): string {
	// Existing campaigns must keep their original key. DEV never reads or migrates it.
	const prefix = mode === 'campaign' ? 'quizmate.arcade' : 'quizmate.arcade.dev';
	return `${prefix}.treasure-island.v1.${id}`;
}

export function read(key: string): Save {
	try {
		const s: Save = JSON.parse(localStorage.getItem(key) ?? 'null');
		const valid = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max;
		const coins = (a: number[]) =>
			Array.isArray(a) &&
			a.length <= 3 &&
			new Set(a).size === a.length &&
			a.every((v) => valid(v, 2));
		if (
			s?.stars.length === 5 &&
			s.stars.every((n) => valid(n, 7)) &&
			s.coins.length === 5 &&
			s.coins.every(coins) &&
			Object.keys(defaults).every((k) => {
				const key = k as keyof Options;
				return typeof defaults[key] === 'number'
					? valid(Number(s.options[key]), 100)
					: typeof s.options[key] === 'boolean';
			}) &&
			(!s.run ||
				(valid(s.run.level, 4) &&
					valid(s.run.stage, 3) &&
					(s.run.solved == null ||
						(s.run.level === 0 &&
							coins(s.run.solved) &&
							s.run.solved.length === s.run.stage)) &&
					coins(s.run.coins) &&
					s.run.misses.length === 3 &&
					s.run.misses.every((n) => valid(n, Number.MAX_SAFE_INTEGER))))
		)
			return s;
	} catch {
		/* Storage may be unavailable. */
	}
	return fresh();
}
export function complete(s: Save, run: Run) {
	const i = run.level;
	s.stars[i] |= 1 | (s.coins[i].length === 3 ? 2 : 0) | (run.misses.some(Boolean) ? 0 : 4);
	s.run = undefined;
}
