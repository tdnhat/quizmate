import { useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@/shared/ui/button';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import { linkPair } from '../utils/arcade.utility';
import type { AnswerInputViewProps } from './answer-input.view';

export default function ConnectView({ question, value, onChange, disabled }: AnswerInputViewProps) {
	const [source, setSource] = useState<number>();
	const [announcement, setAnnouncement] = useState('');
	const board = useRef<HTMLDivElement>(null);
	const [lines, setLines] = useState<number[][]>([]);
	const matches = value?.kind === 'matching' ? value.matches : {};
	const { answers, matchOptions } = question;

	useLayoutEffect(() => {
		const root = board.current!;
		const cards = root.querySelectorAll('button');
		function draw() {
			const bounds = root.getBoundingClientRect();
			const pairs = value?.kind === 'matching' ? value.matches : {};
			setLines(
				answers.flatMap(({ id }, index) => {
					const target = matchOptions.indexOf(pairs[id]);
					if (target < 0) return [];
					const from = cards[index].getBoundingClientRect();
					const to = cards[answers.length + target].getBoundingClientRect();
					if (from.right >= to.left) return [];
					return [
						[
							from.right - bounds.left,
							from.top + from.height / 2 - bounds.top,
							to.left - bounds.left,
							to.top + to.height / 2 - bounds.top,
						],
					];
				}),
			);
		}
		draw();
		if (typeof ResizeObserver === 'undefined') return;
		const observer = new ResizeObserver(draw);
		cards.forEach((card) => observer.observe(card));
		observer.observe(root);
		return () => observer.disconnect();
	}, [answers, matchOptions, value]);

	function connect(id: number | undefined, target: string) {
		const card = answers.find((answer) => answer.id === id);
		if (!card || disabled) return;
		const previous = answers.find((answer) => matches[answer.id] === target);
		const next = linkPair(matches, card.id, target);
		setAnnouncement(
			(previous ? M.unlinked(previous.text) : '') +
				(next[card.id] ? M.linked(card.text, target) : ''),
		);
		setSource(undefined);
		onChange({ kind: 'matching', matches: next });
	}

	return (
		<div ref={board} className="relative grid gap-4 sm:grid-cols-2 sm:gap-16">
			<svg
				aria-hidden="true"
				className="pointer-events-none absolute size-full text-brand-default"
			>
				{lines.map(([x1, y1, x2, y2], index) => (
					<line
						key={index}
						x1={x1}
						y1={y1}
						x2={x2}
						y2={y2}
						stroke="currentColor"
						strokeWidth="2"
					/>
				))}
			</svg>
			<div className="flex min-w-0 flex-col gap-2">
				<h3 className="font-semibold">{M.source}</h3>
				{answers.map(({ id, text }) => (
					<Button
						key={id}
						draggable={!disabled}
						disabled={disabled}
						className="min-h-11 wrap-anywhere"
						variant={source === id ? 'default' : 'outline'}
						aria-pressed={source === id}
						onDragStart={(event) =>
							event.dataTransfer.setData('text/plain', String(id))
						}
						onClick={() => {
							setSource(id);
							setAnnouncement(M.selected(text));
						}}
					>
						{text}
						{matches[id] && ' → ' + matches[id]}
					</Button>
				))}
			</div>
			<div className="flex min-w-0 flex-col gap-2">
				<h3 className="font-semibold">{M.target}</h3>
				{matchOptions.map((target) => {
					const owner = answers.find(({ id }) => matches[id] === target);
					return (
						<Button
							key={target}
							variant="outline"
							disabled={disabled}
							className="min-h-11 wrap-anywhere"
							onDragOver={(event) => event.preventDefault()}
							onDrop={(event) => {
								event.preventDefault();
								connect(Number(event.dataTransfer.getData('text/plain')), target);
							}}
							onClick={() => connect(source ?? owner?.id, target)}
						>
							{target}
							{owner && ' ✓'}
						</Button>
					);
				})}
			</div>
			<span className="sr-only" role="status">
				{announcement}
			</span>
		</div>
	);
}
