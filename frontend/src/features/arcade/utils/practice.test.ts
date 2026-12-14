import { describe, expect, it } from 'vitest';
import { topics } from '../fixtures/topics';
import { check, choiceOrder, currentAttempt, finish, mix, type Progress } from './practice';

const empty: Progress = { review: [], history: [] };
const topic = topics[0];
const item = topic.challenges[0];

function review(): Progress {
	return {
		...empty,
		active: {
			topic: topic.name,
			mode: 'review',
			round: 'main',
			index: 0,
			queue: [item.id],
			order: choiceOrder(item),
			first: [],
			retries: [],
		},
	};
}

describe('Arcade practice prototype', () => {
	it('mixes eight unique tasks, with valid solution references for every board', () => {
		const ids = new Set<string>();
		for (const t of topics) {
			const queue = mix(t, empty, 'practice');
			expect(queue).toHaveLength(8);
			expect(new Set(queue).size).toBe(8);
			for (const c of t.challenges) {
				expect(ids.has(c.id)).toBe(false);
				ids.add(c.id);
				expect(c.accepted.length).toBeGreaterThan(0);
				for (const solution of c.accepted) {
					expect(solution).toHaveLength(c.slots);
					solution.forEach((id, i) =>
						expect((i === 0 && c.steps ? c.steps : c.choices)[id]).toBeTruthy(),
					);
				}
			}
		}
	});

	it('isolates mistakes by topic and accepts a short review', () => {
		const state = { ...empty, review: [item.id, topics[1].challenges[0].id] };
		expect(mix(topic, state, 'review')).toEqual([item.id]);
		expect(mix(topics[2], state, 'review')).toEqual([]);
	});

	it('retains first-pass errors across reload and a successful second pass', () => {
		const wrong = check(review(), item, [0]);
		expect(wrong.review).toEqual([item.id]);
		const restored: Progress = JSON.parse(JSON.stringify(wrong));
		expect(currentAttempt(restored.active!)?.correct).toBe(false);
		expect(check(restored, item, [1])).toBe(restored);
		const run = restored.active!;
		const order = choiceOrder(item, run.order);
		expect(order).not.toEqual(run.order);
		const fixed = check({ ...restored, active: { ...run, round: 'retry', order } }, item, [1]);
		const result = finish(fixed, '2026-12-14');
		expect(result.review).toEqual([]);
		expect(result.history[0].first[0].correct).toBe(false);
		expect(result.history[0].retries[0].correct).toBe(true);
		expect(finish(result, '2026-12-14')).toBe(result);
	});

	it('requires a full answer and accepts both sums in Build it', () => {
		const sum = topic.challenges[2];
		const state = {
			...empty,
			active: { ...review().active!, queue: [sum.id], order: choiceOrder(sum) },
		};
		expect(check(state, sum, [0])).toBe(state);
		expect(finish(state, '2026-12-14')).toBe(state);
		for (const answer of [
			[0, 1, 2],
			[2, 1, 0],
		]) {
			expect(check(state, sum, answer).active?.first[0].correct).toBe(true);
		}
	});
});
