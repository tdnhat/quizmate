import { arcadeApi } from '../../api/arcade.api';
import type { TreasureProgress } from '../../models/response/arcade.response';
import type { Save } from './island';

export function snapshot(save: Save): Omit<TreasureProgress, 'version'> {
	const { stars, coins, ended, run } = save;
	return {
		stars: [...stars],
		coins: coins.map((c) => [...c]),
		ended,
		run: run
			? {
					level: run.level,
					stage: run.stage,
					solved: run.solved ? [...run.solved] : null,
					misses: [...run.misses],
				}
			: null,
	};
}

export function restore(remote: TreasureProgress, local: Save): Save {
	const { stars, coins, ended, run } = remote;
	return {
		stars,
		coins,
		ended,
		options: local.options,
		run: run ? { ...run, coins: coins[run.level] } : undefined,
	};
}

// Coalesce checkpoints while a previous PUT is in flight. Never retry a stale version blindly.
export function createWriter(
	version: number,
	report: (status: 'saving' | 'saved' | 'failed') => void,
) {
	let pending: ReturnType<typeof snapshot> | undefined;
	let writing = false;
	let failed = false;
	return async (save: Save) => {
		if (failed) return;
		pending = snapshot(save);
		if (writing) return;
		writing = true;
		report('saving');
		try {
			while (pending) {
				const body: TreasureProgress = { ...pending, version };
				pending = undefined;
				version = await arcadeApi.saveTreasure(body);
			}
			report('saved');
		} catch {
			failed = true;
			report('failed');
		} finally {
			writing = false;
		}
	};
}
