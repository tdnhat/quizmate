import { useEffect, useRef, type Touch } from 'react';
import { Button } from '@/shared/ui/button';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import type { AnswerInputViewProps } from './answer-input.view';

export default function RunnerView({
	question,
	value,
	onChange,
	disabled,
	confirmed,
}: AnswerInputViewProps & { confirmed: boolean }) {
	const { answers } = question;
	const lane = answers.findIndex(
		({ id }) => value?.kind === 'choice' && value.answerIds[0] === id,
	);
	const canvas = useRef<HTMLCanvasElement>(null);
	const swipe = useRef<Touch | null>(null);
	const count = answers.length;

	useEffect(() => {
		const scene = canvas.current!;
		const context = scene.getContext('2d');
		if (!context) return;
		const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
		let frame = 0;
		const width = scene.width / count;
		const start = performance.now();
		function draw(now: number) {
			if (!context) return;
			const progress = !confirmed
				? 0
				: motion?.matches
					? 1
					: Math.min(1, Math.max(0, now - start) / 420);
			context.clearRect(0, 0, scene.width, scene.height);
			context.strokeStyle = context.fillStyle = getComputedStyle(scene).color;
			context.lineWidth = 5;
			for (let index = 0; index < count; index++) {
				const x = (index + 0.5) * width;
				context.beginPath();
				context.moveTo(x - 48, 55);
				context.lineTo(x - 48, 20);
				context.lineTo(x + 48, 20);
				context.lineTo(x + 48, 55);
				context.stroke();
				if (lane === index) {
					const y = 135 - 120 * progress;
					context.beginPath();
					context.moveTo(x, y - 14);
					context.lineTo(x + 18, y + 14);
					context.lineTo(x - 18, y + 14);
					context.fill();
				}
			}
			if (confirmed && progress < 1 && !document.hidden) frame = requestAnimationFrame(draw);
		}
		function refresh() {
			cancelAnimationFrame(frame);
			if (!document.hidden) draw(performance.now());
		}
		refresh();
		document.addEventListener('visibilitychange', refresh);
		motion?.addEventListener('change', refresh);
		return () => {
			cancelAnimationFrame(frame);
			document.removeEventListener('visibilitychange', refresh);
			motion?.removeEventListener('change', refresh);
		};
	}, [lane, count, confirmed]);

	function select(index: number) {
		if (!disabled && answers[index] && lane !== index)
			onChange({ kind: 'choice', answerIds: [answers[index].id] });
	}

	function steer(direction: number) {
		select(lane < 0 ? (direction > 0 ? 0 : count - 1) : lane + direction);
	}

	return (
		<fieldset
			className="min-w-0 touch-pan-y space-y-2"
			onKeyDown={(event) => {
				if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
				event.preventDefault();
				steer(event.key === 'ArrowLeft' ? -1 : 1);
			}}
			onTouchStart={(event) => {
				swipe.current = event.touches.length === 1 ? event.touches[0] : null;
			}}
			onTouchCancel={() => {
				swipe.current = null;
			}}
			onTouchEnd={(event) => {
				if (swipe.current === null) return;
				const end = event.changedTouches[0];
				const distance = end.clientX - swipe.current.clientX;
				const vertical = end.clientY - swipe.current.clientY;
				swipe.current = null;
				if (Math.abs(distance) >= 36 && Math.abs(distance) > Math.abs(vertical)) {
					steer(Math.sign(distance));
				}
			}}
		>
			<legend className="sr-only">{M.gates}</legend>
			<div className="flex gap-2">
				{answers.map(({ id, text }, index) => (
					<Button
						key={id}
						disabled={disabled}
						aria-pressed={index === lane}
						className="min-h-11 min-w-11 flex-1 wrap-anywhere px-1"
						variant={lane === index ? 'default' : 'outline'}
						onClick={() => select(index)}
					>
						{text}
					</Button>
				))}
			</div>
			<canvas
				ref={canvas}
				width={600}
				height={160}
				aria-hidden="true"
				className="w-full text-brand-default"
			/>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Button
					variant="outline"
					disabled={disabled || lane === 0}
					className="min-h-11"
					onClick={() => steer(-1)}
				>
					{M.left}
				</Button>
				<span role="status" className="min-w-0 flex-1 wrap-anywhere text-center">
					{lane >= 0 && M.selected(answers[lane].text)}
				</span>
				<Button
					variant="outline"
					disabled={disabled || lane === count - 1}
					className="min-h-11"
					onClick={() => steer(1)}
				>
					{M.right}
				</Button>
			</div>
		</fieldset>
	);
}
