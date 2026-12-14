import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { ARCADE_MESSAGES as M, ANSWER_INPUT_MESSAGES as A } from '../configurations/messages.const';
import type { AnswerInputViewProps } from './answer-input.view';

export default function TimelineView({
	question,
	value,
	onChange,
	disabled,
}: AnswerInputViewProps) {
	const [announcement, setAnnouncement] = useState('');
	const list = useRef<HTMLOListElement>(null);
	const order =
		value?.kind === 'ordering' ? value.answerIds : question.answers.map(({ id }) => id);
	const labels = new Map(question.answers.map(({ id, text }) => [id, text]));

	const moved = useRef<number | null>(null);
	useLayoutEffect(() => {
		if (moved.current === null) return;
		list.current?.querySelector<HTMLElement>(`[data-card="${moved.current}"]`)?.focus();
		moved.current = null;
	}, [value]);

	function move(id: number, position: number) {
		if (disabled || !order.includes(id) || order[position] === id) return;
		const next = order.filter((item) => item !== id);
		next.splice(position, 0, id);
		onChange({ kind: 'ordering', answerIds: next });
		setAnnouncement(M.moved(labels.get(id)!, position + 1));
		moved.current = id;
	}

	return (
		<>
			<ol ref={list} className="space-y-2">
				{order.map((id, index) => (
					<li
						key={id}
						data-card={id}
						tabIndex={-1}
						draggable={!disabled}
						className="flex flex-wrap items-center gap-2 rounded-control border border-border-default bg-surface p-2 focus:outline-2 focus:outline-focus-ring"
						onDragStart={(event) =>
							event.dataTransfer.setData('text/plain', String(id))
						}
						onDragOver={(event) => event.preventDefault()}
						onDrop={(event) => {
							event.preventDefault();
							move(Number(event.dataTransfer.getData('text/plain')), index);
						}}
					>
						<span>{index + 1}.</span>
						<span className="min-w-0 flex-1 wrap-anywhere">{labels.get(id)}</span>
						<Button
							variant="outline"
							className="min-h-11 min-w-11 px-2"
							aria-label={A.moveUp(labels.get(id)!)}
							disabled={disabled || !index}
							onClick={() => move(id, index - 1)}
						>
							<ArrowUp aria-hidden="true" />
						</Button>
						<Button
							variant="outline"
							className="min-h-11 min-w-11 px-2"
							aria-label={A.moveDown(labels.get(id)!)}
							disabled={disabled || index === order.length - 1}
							onClick={() => move(id, index + 1)}
						>
							<ArrowDown aria-hidden="true" />
						</Button>
					</li>
				))}
			</ol>
			<span role="status" className="sr-only">
				{announcement}
			</span>
		</>
	);
}
