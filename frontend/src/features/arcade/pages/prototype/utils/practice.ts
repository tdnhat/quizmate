import type { Sample, Topic } from '../../../models/challenge.model';

export interface Attempt {
	id: string;
	answer: number[];
	order: number[];
	correct: boolean;
}

export interface Session {
	topic: string;
	mode: 'practice' | 'review';
	round: 'main' | 'retry';
	queue: string[];
	first: Attempt[];
	retries: Attempt[];
	index: number;
	order: number[];
}

export interface Summary {
	topic: string;
	date: string;
	first: Attempt[];
	retries: Attempt[];
}

export interface Progress {
	active?: Session;
	history: Summary[];
	review: string[];
}

export function mix(topic: Topic, progress: Progress, mode: Session['mode']) {
	const previous = progress.history.flatMap((entry) => entry.first.map(({ id }) => id));
	const due = topic.challenges.filter(({ id }) => progress.review.includes(id));
	const others = topic.challenges.filter(({ id }) => !progress.review.includes(id));
	// History is newest first. Unseen challenges precede the least recently played.
	const age = (item: Sample) => {
		const index = previous.indexOf(item.id);
		return index === -1 ? Number.MAX_SAFE_INTEGER : index;
	};
	others.sort((a, b) => age(b) - age(a));
	const pool = mode === 'review' ? due : [...due.slice(0, 3), ...others, ...due.slice(3)];
	const selected = pool.slice(0, 8);
	const result: Sample[] = [];
	while (selected.length) {
		const next = selected.findIndex((item) => item.game !== result[result.length - 1]?.game);
		result.push(...selected.splice(Math.max(0, next), 1));
	}
	return result.map(({ id }) => id);
}

export function choiceOrder(item: Sample, original?: number[]) {
	const order = item.choices.map((_, i) => i);
	for (let i = order.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[order[i], order[j]] = [order[j], order[i]];
	}
	if (original && order.every((v, i) => original[i] === v)) order.reverse();
	return order;
}

export function currentAttempt(run: Session): Attempt | undefined {
	return (run.round === 'main' ? run.first : run.retries)[run.index];
}

export function check(progress: Progress, item: Sample, answer: number[]): Progress {
	const run = progress.active;
	if (
		!run ||
		currentAttempt(run) ||
		run.queue[run.index] !== item.id ||
		answer.length !== item.slots
	)
		return progress;
	const correct = item.accepted.some((key) => key.every((n, i) => answer[i] === n));
	const attempt = { id: item.id, answer, correct, order: run.order };
	const field = run.round === 'main' ? 'first' : 'retries';
	const review = progress.review.filter((id) => id !== item.id);
	if (!correct) review.push(item.id);
	return {
		...progress,
		review,
		active: { ...run, [field]: [...run[field], attempt] },
	};
}

export function finish(progress: Progress, date: string): Progress {
	const run = progress.active;
	if (!run || run.index !== run.queue.length - 1 || !currentAttempt(run)) return progress;
	const { topic, first, retries } = run;
	return {
		review: progress.review,
		history: [{ topic, first, retries, date }, ...progress.history],
	};
}
