import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkpointLabel, complete, fresh, islandSaveKey, levels, read, solution, start } from './island';

describe('Treasure Island', () => {
	it('distinguishes replay checkpoints even when rewards match', () => {
		expect(checkpointLabel(start(0))).toBe('Đảo 1 · Đã giải 0/3 thử thách');
		expect(checkpointLabel({ ...start(1), solved: [2] })).toBe('Đảo 2 · Đã giải 1/3 thử thách');
		expect(checkpointLabel({ ...start(1), stage: 2 })).toContain('2/3');
		expect(checkpointLabel(null)).toBe(checkpointLabel(undefined));
	});
	it('preserves existing campaigns and isolates DEV progress by account', () => {
		const campaign = islandSaveKey(42, 'campaign');
		expect(campaign).toBe('quizmate.arcade.treasure-island.v1.42');
		const dev = islandSaveKey(42, 'dev');
		expect(dev).not.toBe(campaign);
		expect(dev).not.toBe(islandSaveKey(43, 'dev'));
		expect(dev).not.toBe(islandSaveKey('guest', 'dev'));
	});
	it('keeps the three puzzles of each island solvable', () => {
		expect(levels.map((l) => l.puzzles.map(solution))).toEqual([
			[
				[2, 8],
				[9, 17],
				[8, 24],
			],
			[
				[12, 21],
				[25, 40],
				[15, 27],
			],
			[[5, 7], [17], [19, 23]],
			[[30], [36, 51], [13, 31]],
			[[42, 54], [53], [35, 65, 80]],
		]);
	});
	it('leaves the approaches and exits of every river crossing open', () => {
		levels.forEach((level, i) => {
			const map = JSON.parse(readFileSync('public/treasure/level-' + i + '.json', 'utf8'));
			level.puzzles.forEach((p, stage) => {
				if (p.kind !== 'path') return;
				for (const row of [3, 6, 9, 12]) {
					for (let x = 6; x <= 10; x++)
						expect(map.layers[2].data[row * map.width + stage * 13 + x]).toBe(0);
				}
			});
		});
	});
	it('keeps each best achievement across replays', () => {
		const save = fresh();
		const run = start(0);
		run.misses[1] = 1;
		save.coins[0] = [0, 1, 2];
		complete(save, run);
		expect(save.stars[0]).toBe(3);
		complete(save, start(0));
		complete(save, run);
		expect(save.stars[0]).toBe(7);
	});
	it('recovers only valid checkpoint positions', () => {
		const key = 'treasure.checkpoint.test';
		const save = fresh();
		save.run = start(2);
		save.run.stage = 2;
		try {
			localStorage.setItem(key, JSON.stringify(save));
			expect(read(key)).toEqual(save);
			save.run.stage = 7;
			localStorage.setItem(key, JSON.stringify(save));
			expect(read(key)).toEqual(fresh());
		} finally {
			localStorage.removeItem(key);
		}
	});
});
