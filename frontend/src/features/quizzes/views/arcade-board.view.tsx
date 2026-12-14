import { Component, lazy, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { PageLoader } from '@/shared/ui/page-loader';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import { completeAnswer, type Game } from '../utils/arcade.utility';
import type { AnswerValue } from '../models/view/answer-input.model';
import type { AnswerInputViewProps } from './answer-input.view';

const boards = {
	connect: lazy(() => import('./connect.view')),
	timeline: lazy(() => import('./timeline.view')),
	runner: lazy(() => import('./runner.view')),
};

class BoardBoundary extends Component<{ children: ReactNode; onFailure: () => void }> {
	state = { failed: false };
	static getDerivedStateFromError() {
		return { failed: true };
	}
	componentDidCatch() {
		this.props.onFailure();
	}
	render() {
		return this.state.failed ? null : this.props.children;
	}
}

interface BoardProps extends AnswerInputViewProps {
	game: Game;
	confirmed: boolean;
	onConfirm: (answer: AnswerValue) => void;
	onFallback: () => void;
	sound: boolean;
	onSoundChange: (enabled: boolean) => void;
}

export function ArcadeBoardView({
	game,
	confirmed,
	onConfirm,
	onFallback,
	sound,
	onSoundChange,
	...input
}: BoardProps) {
	const Board = boards[game];
	const root = useRef<HTMLDivElement>(null);
	const audio = useRef<AudioContext | null>(null);
	const draft =
		input.value ??
		(game === 'timeline'
			? { kind: 'ordering' as const, answerIds: input.question.answers.map(({ id }) => id) }
			: undefined);

	useEffect(() => {
		const stop = () => {
			void audio.current?.close();
			audio.current = null;
		};
		document.addEventListener('visibilitychange', stop);
		return () => {
			document.removeEventListener('visibilitychange', stop);
			stop();
		};
	}, []);

	useEffect(() => {
		const element = root.current!;
		if (typeof ResizeObserver === 'undefined') return;
		const observer = new ResizeObserver(() => {
			if (element.clientWidth && element.scrollWidth > element.clientWidth + 1) onFallback();
		});
		observer.observe(element);
		return () => observer.disconnect();
	}, [onFallback]);

	function confirm() {
		if (!draft || confirmed || input.disabled) return;
		onConfirm(draft);
		if (sound && window.AudioContext && !document.hidden) {
			const context = (audio.current ??= new AudioContext());
			const tone = context.createOscillator();
			const volume = context.createGain();
			volume.gain.value = 0.05;
			volume.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.12);
			tone.connect(volume).connect(context.destination);
			tone.start();
			tone.stop(context.currentTime + 0.12);
		}
	}

	return (
		<div ref={root} className="space-y-4">
			<p>
				<strong>{M.names[game]}</strong> · {M.instructions[game]}
			</p>
			<BoardBoundary onFailure={onFallback}>
				<Suspense fallback={<PageLoader />}>
					<Board {...input} confirmed={confirmed} />
				</Suspense>
			</BoardBoundary>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Button
					className="min-h-11"
					disabled={input.disabled || confirmed || !completeAnswer(input.question, draft)}
					onClick={confirm}
				>
					{M.confirm}
				</Button>
				<label className="flex min-h-11 items-center gap-2 text-sm">
					<Checkbox checked={sound} onCheckedChange={onSoundChange} />
					{M.sound}
				</label>
			</div>
			<p role="status">{confirmed && M.saved}</p>
		</div>
	);
}
