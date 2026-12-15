import { expect, it, vi } from 'vitest';
import { arcadeApi } from '../../api/arcade.api';
import { createWriter, restore, snapshot } from './cloud';
import { fresh, start } from './island';

vi.mock('../../api/arcade.api', () => ({ arcadeApi: { saveTreasure: vi.fn() } }));

it('keeps local options and restores the active level coins from server data', () => {
	const local = fresh();
	local.options.mute = true;
	const state = fresh();
	state.run = start(0);
	state.coins[0] = [1];
	const remote = { ...snapshot(state), version: 1 };
	expect(remote).not.toHaveProperty('options');
	const restored = restore(remote, local);
	expect(restored.options.mute).toBe(true);
	expect(restored.run?.coins).toEqual([1]);
});

it('serializes writes and keeps only the latest queued checkpoint', async () => {
	const put = vi.mocked(arcadeApi.saveTreasure).mockReset();
	put.mockResolvedValueOnce(1).mockResolvedValueOnce(2);
	const state = fresh();
	state.run = start(0);
	const write = createWriter(0, vi.fn());
	const first = write(state);
	state.run.stage = 1;
	void write(state);
	state.run.stage = 2;
	void write(state);
	await first;
	expect(put.mock.calls.map(([body]) => [body.version, body.run?.stage])).toEqual([
		[0, 0],
		[1, 2],
	]);
});

it('does not overwrite a newer version after a conflict', async () => {
	const put = vi.mocked(arcadeApi.saveTreasure).mockReset();
	put.mockRejectedValueOnce({ status: 409 });
	const report = vi.fn();
	const write = createWriter(2, report);
	await write(fresh());
	await write(fresh());
	expect(put).toHaveBeenCalledTimes(1);
	expect(report).toHaveBeenLastCalledWith('failed');
});
