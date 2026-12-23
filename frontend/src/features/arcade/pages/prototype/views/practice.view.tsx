import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronLeft, XCircle } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { cn } from '@/lib/cn';
import { describe, gameNames, type Sample, type Topic } from '../../../models/challenge.model';
import { currentAttempt, type Session, type Summary } from '../utils/practice';
import { ChallengeBoard } from './challenge-board.view';

interface Props {
	run: Session;
	item: Sample;
	onExit: () => void;
	onCheck: (values: number[]) => void;
	onNext: () => void;
	onFinish: () => void;
}

export function PracticeView({ run, item, onExit, onCheck, onNext, onFinish }: Props) {
	const [exit, setExit] = useState(false);
	const attempt = currentAttempt(run);
	const heading = useRef<HTMLHeadingElement>(null);
	const feedback = useRef<HTMLDivElement>(null);
	const last = run.index === run.queue.length - 1;
	const retry = last && run.round === 'main' && run.first.some((a) => !a.correct);
	const count = run.index + Number(!!attempt);
	const { id, game, prompt, slots, choices, steps } = item;

	useEffect(() => {
		const focus = attempt ? feedback.current : heading.current;
		focus?.focus({ preventScroll: true });
		if (attempt) focus?.scrollIntoView({ block: 'nearest' });
		else window.scrollTo(0, 0);
	}, [id, run.round, attempt]);

	return (
		<div className="mx-auto max-w-3xl space-y-5">
			<header className="space-y-3">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<Button variant="secondary" className="min-h-11" onClick={() => setExit(true)}>
						<ChevronLeft aria-hidden="true" />
						Exit
					</Button>
					<strong>{run.topic}</strong>
					<span aria-live="polite" className="type-numeric">
						{count} of {run.queue.length} answered
					</span>
				</div>
				<div className="flex gap-1" aria-hidden="true">
					{run.queue.map((key, i) => (
						<span
							key={key}
							className={cn(
								'h-1.5 flex-1',
								i < count
									? 'bg-brand-default'
									: i === run.index
										? 'bg-text-default'
										: 'bg-border-default',
							)}
						/>
					))}
				</div>
			</header>
			<div className="space-y-2 pt-4">
				<p className="type-small text-text-subtle">
					{run.round === 'retry'
						? 'Try again'
						: run.mode === 'review'
							? 'Review mistakes'
							: 'Practice'}{' '}
					· {gameNames[game]} · {run.index + 1}/{run.queue.length}
				</p>
				<h1 ref={heading} tabIndex={-1} className="type-question max-w-[72ch]">
					{prompt}
				</h1>
			</div>
			<ChallengeBoard
				key={run.round + id}
				item={{ id, game, prompt, slots, choices, steps }}
				order={run.order}
				answer={attempt?.answer}
				onCheck={onCheck}
			/>
			{attempt && (
				<div ref={feedback} tabIndex={-1} className="space-y-4">
					<section
						className={cn(
							'space-y-2 rounded-container border p-4',
							attempt.correct
								? 'bg-success-subtle border-success-default'
								: 'bg-danger-subtle border-danger-default',
						)}
					>
						<h2
							className={cn(
								'type-h3 flex items-center gap-2',
								attempt.correct ? 'text-success-default' : 'text-danger-default',
							)}
						>
							{attempt.correct ? (
								<>
									<CheckCircle2 aria-hidden="true" className="size-5" />
									Correct
								</>
							) : (
								<>
									<XCircle aria-hidden="true" className="size-5" />
									Incorrect
								</>
							)}
						</h2>
						{!attempt.correct && (
							<p>
								Correct answer · <strong>{describe(item, item.accepted[0])}</strong>
							</p>
						)}
						<p>{item.explanation}</p>
						{!attempt.correct && <p className="type-small">Saved for review.</p>}
					</section>
					<footer className="flex flex-wrap justify-end gap-2 pb-4">
						{retry && (
							<Button variant="outline" size="lg" onClick={onFinish}>
								Review later
							</Button>
						)}
						<Button size="lg" onClick={last && !retry ? onFinish : onNext}>
							{retry ? 'Retry mistakes' : last ? 'View summary' : 'Next challenge'}
							<ArrowRight aria-hidden="true" />
						</Button>
					</footer>
				</div>
			)}
			<ConfirmDialog
				open={exit}
				onOpenChange={setExit}
				title="Leave practice?"
				message="Checked mistakes stay in your review list. This unfinished session won’t appear in history."
				confirmText="Leave practice"
				cancelText="Keep practicing"
				onConfirm={onExit}
			/>
		</div>
	);
}

export function PracticeSummary({ entry, topic }: { entry: Summary; topic: Topic }) {
	const missed = entry.first.filter((a) => !a.correct);
	const fixed = entry.retries.filter((a) => a.correct);
	return (
		<>
			<section className="bg-notebook-grid space-y-3 rounded-container border border-border-default bg-surface-default p-6">
				<h2 className="type-h3">Correct on the first try</h2>
				<p className="type-display font-mono tabular-nums">
					{entry.first.length - missed.length} / {entry.first.length}
				</p>
				<p>
					{fixed.length} corrected · {missed.length - fixed.length} left to review at the
					end of this session
				</p>
			</section>
			{missed.length > 0 && (
				<section className="space-y-3">
					<h2 className="type-h2">Mistakes from this session</h2>
					{missed.map((attempt) => {
						const item = topic.challenges.find((c) => c.id === attempt.id)!;
						return (
							<article
								key={item.id}
								className="space-y-2 rounded-container border border-border-default bg-surface-default p-4"
							>
								<p className="type-small text-text-subtle">
									{gameNames[item.game]} ·{' '}
									{fixed.some((a) => a.id === item.id) ? 'Corrected' : 'Missed'}
								</p>
								<h3 className="type-h3">{item.prompt}</h3>
								{item.steps?.map((step, i) => (
									<p key={step}>
										{i + 1}. {step}
									</p>
								))}
								<p>Your answer · {describe(item, attempt.answer)}</p>
								<p>
									Correct answer ·{' '}
									<strong>{describe(item, item.accepted[0])}</strong>
								</p>
								<p className="text-text-subtle">{item.explanation}</p>
							</article>
						);
					})}
				</section>
			)}
		</>
	);
}
