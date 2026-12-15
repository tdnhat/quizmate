import { useEffect, useRef, useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Soundtrack } from '../../games/treasure-island/audio';
import { defaults, start } from '../../games/treasure-island/island';
import { controls, mount, type Hud } from '../../games/treasure-island/game';
import { Joystick } from '../../games/treasure-island/joystick';
import '../../games/treasure-island/treasure.css';
import { ActionBar } from '../action-bar.view';
import { boards, type BoardProps } from './index';

export default function TreasureBoard(props: BoardProps) {
	const { item, busy, onCheck } = props;
	const viewport = useRef<HTMLDivElement>(null);
	const [input] = useState(controls);
	const [draft, setDraft] = useState<number[]>([]);
	const [hud, setHud] = useState<Hud>();
	const [classic, setClassic] = useState(false);
	// The session keys boards by position. Refetching an unanswered turn must retain its draft.
	const [turn] = useState(item);
	useEffect(() => {
		if (classic || !viewport.current) return;
		const audio = new Soundtrack(defaults);
		let game: ReturnType<typeof mount>;
		try {
			game = mount(viewport.current, {
				run: start(0),
				options: defaults,
				audio,
				controls: input,
				practice: { choices: turn.choices, slots: turn.slots, draft: setDraft },
				hud: setHud,
				error: () => setClassic(true),
				save: () => {},
				finish: () => {},
			});
		} catch {
			setClassic(true);
			return;
		}
		const lost = () => setClassic(true);
		game.canvas.addEventListener('webglcontextlost', lost);
		return () => {
			game.canvas?.removeEventListener('webglcontextlost', lost);
			game.destroy(true);
			audio.destroy();
		};
	}, [turn, input, classic]);
	useEffect(() => {
		input.paused = busy;
	}, [input, busy]);
	if (classic) {
		const Board = boards[item.game];
		return <Board {...props} />;
	}
	const selected = draft.map((id) => item.choices.find((c) => c.id === id)?.text).join(' → ');
	const complete = draft.length === item.slots;
	return (
		<>
			<div className="ti ti-practice">
				<div className="ti-world" ref={viewport} />
				{!busy && <Joystick input={input} />}
				<div className="ti-foot">
					<button
						className="ti-medal hand"
						disabled={busy || !hud?.action || complete}
						aria-label={hud?.action || 'Nhặt'}
						onClick={() => (input.act = true)}
					>
						<kbd>E</kbd>
					</button>
				</div>
			</div>
			<p className="type-small">
				{hud?.hint || 'WASD để di chuyển hoặc kéo bên trái. Nhấn E để nhặt ngọc.'}
			</p>
			<Button variant="outline" disabled={busy} onClick={() => setClassic(true)}>
				Dùng bảng lựa chọn
			</Button>
			<ActionBar>
				<span className="mr-auto" role="status">
					{draft.length}/{item.slots} {selected}
				</span>
				<Button
					variant="outline"
					disabled={busy || !draft.length}
					onClick={() => (input.reset = true)}
				>
					Chọn lại
				</Button>
				<Button disabled={busy || !complete} onClick={() => onCheck(draft)}>
					Kiểm tra
				</Button>
			</ActionBar>
		</>
	);
}
