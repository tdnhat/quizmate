import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, Clock, Layers, Play } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { topics } from './fixtures/topics';
import { gameNames } from '../../models/challenge.model';
import {
	check,
	choiceOrder,
	currentAttempt,
	finish,
	mix,
	type Progress,
	type Session,
	type Summary,
} from './utils/practice';
import { Catalogue, History } from './views/catalogue.view';
import { PracticeSummary, PracticeView } from './views/practice.view';

const storageKey = 'quizmate.arcade.prototype.v1';

function loadProgress(): Progress {
	try {
		const stored = sessionStorage.getItem(storageKey);
		if (stored) {
			const data: Progress = JSON.parse(stored);
			if (Array.isArray(data.review) && Array.isArray(data.history)) return data;
		}
	} catch {
		// A tab with storage blocked can still play in memory.
	}
	return { review: [], history: [] };
}

export default function ArcadePrototypePage() {
	const [progress, setProgress] = useState(loadProgress);
	const [topic, setTopic] = useState(() => topics.find((t) => t.name === progress.active?.topic));
	const [summary, setSummary] = useState<Summary>();
	const [temporary, setTemporary] = useState(false);
	const main = useRef<HTMLElement>(null);
	const run = progress.active;

	useEffect(() => {
		if (!run) {
			main.current?.focus({ preventScroll: true });
			window.scrollTo(0, 0);
		}
	}, [topic, summary, run]);

	function save(next: Progress) {
		setProgress(next);
		try {
			sessionStorage.setItem(storageKey, JSON.stringify(next));
		} catch {
			setTemporary(true);
		}
	}

	function start(mode: Session['mode']) {
		if (!topic) return;
		const queue = mix(topic, progress, mode);
		if (!queue.length) return;
		const order = choiceOrder(topic.challenges.find((c) => c.id === queue[0])!);
		setSummary(undefined);
		save({
			...progress,
			active: {
				topic: topic.name,
				mode,
				queue,
				order,
				index: 0,
				round: 'main',
				first: [],
				retries: [],
			},
		});
	}

	function next() {
		if (!topic || !run || !currentAttempt(run)) return;
		const retry = run.round === 'main' && run.index === run.queue.length - 1;
		const queue = retry ? run.first.filter((a) => !a.correct).map((a) => a.id) : run.queue;
		const index = retry ? 0 : run.index + 1;
		const item = topic.challenges.find((c) => c.id === queue[index]);
		if (!item) return;
		const order = choiceOrder(item, run.first.find((a) => a.id === item.id)?.order);
		save({
			...progress,
			active: { ...run, round: retry ? 'retry' : run.round, queue, index, order },
		});
	}

	function complete() {
		const result = finish(progress, new Date().toISOString());
		save(result);
		setSummary(result.history[0]);
	}

	function openHistory(entry: Summary) {
		setTopic(topics.find((t) => t.name === entry.topic));
		setSummary(entry);
	}

	const item = topic?.challenges.find((c) => run && c.id === run.queue[run.index]);
	const due = topic?.challenges.filter((c) => progress.review.includes(c.id)).length ?? 0;
	const games = [...new Set(topic?.challenges.map((c) => c.game))];

	return (
		<main
			ref={main}
			tabIndex={-1}
			className="page-reading min-h-dvh space-y-6 px-4 py-6 text-text-default outline-none md:px-8"
		>
			{temporary && <p role="alert">Storage unavailable. Progress may be lost on reload.</p>}
			{run && item ? (
				<PracticeView
					run={run}
					item={item}
					onExit={() => save({ ...progress, active: undefined })}
					onCheck={(answer) => save(check(progress, item, answer))}
					onNext={next}
					onFinish={complete}
				/>
			) : topic ? (
				<>
					<Button
						variant="secondary"
						className="min-h-11"
						onClick={() => (summary ? setSummary(undefined) : setTopic(undefined))}
					>
						<ChevronLeft aria-hidden="true" />
						{summary ? topic.name : 'Arcade'}
					</Button>
					<PageHeader
						title={summary ? 'Session summary' : topic.name}
						eyebrow={summary ? topic.name : topic.subject + ' · Grade ' + topic.grade}
						subtitle={
							summary ? new Date(summary.date).toLocaleString() : topic.description
						}
					/>
					{summary ? (
						<PracticeSummary entry={summary} topic={topic} />
					) : (
						<section className="space-y-4 rounded-container border border-border-default bg-surface-default p-5">
							<div className="flex flex-wrap items-center gap-4">
								<span className="flex items-center gap-2">
									<Layers aria-hidden="true" className="size-5" />8 challenges
								</span>
								<span className="flex items-center gap-2">
									<Clock aria-hidden="true" className="size-5" />
									About 4 min
								</span>
							</div>
							<p className="text-text-subtle">
								{games.map((g) => gameNames[g]).join(' · ')}
							</p>
						</section>
					)}
					<div className="flex flex-wrap gap-3">
						<Button
							size="lg"
							variant={summary && due ? 'outline' : 'default'}
							onClick={() => start('practice')}
						>
							<Play aria-hidden="true" />
							{summary ? 'Practice again' : 'Start practice'}
						</Button>
						<Button
							size="lg"
							variant={summary && due ? 'default' : 'outline'}
							disabled={!due}
							onClick={() => start('review')}
						>
							Review mistakes ({due})
						</Button>
					</div>
					{!summary && (
						<History
							entries={progress.history.filter((e) => e.topic === topic.name)}
							open={openHistory}
						/>
					)}
				</>
			) : (
				<>
					<Catalogue progress={progress} open={setTopic} />
					<History entries={progress.history} open={openHistory} />
					<p className="type-small text-text-subtle">
						Sample content · Progress stays in this tab. No Solo results are recorded.
					</p>
				</>
			)}
		</main>
	);
}
