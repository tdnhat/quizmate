import { useState, type PointerEvent } from 'react';
import type { Controls } from './game';
export function Joystick({ input }: { input: Controls }) {
	const [stick, setStick] = useState<{
		x: number;
		y: number;
		dx: number;
		dy: number;
		id: number;
	}>();
	function slide(e: PointerEvent<HTMLDivElement>) {
		if (stick?.id !== e.pointerId) return;
		const x = e.clientX - stick.x,
			y = e.clientY - stick.y,
			d = Math.hypot(x, y);
		const scale = Math.max(44, d);
		input.x = x / scale;
		input.y = y / scale;
		input.running = d > 40;
		setStick({ ...stick, dx: input.x * 44, dy: input.y * 44 });
	}
	function release(e: PointerEvent<HTMLDivElement>) {
		if (stick?.id !== e.pointerId) return;
		input.x = input.y = 0;
		input.running = false;
		setStick(undefined);
	}
	return (
		<div
			className="ti-zone"
			onPointerDown={(e) => {
				if (stick) return;
				e.currentTarget.setPointerCapture(e.pointerId);
				setStick({ x: e.clientX, y: e.clientY, dx: 0, dy: 0, id: e.pointerId });
			}}
			onPointerMove={slide}
			onLostPointerCapture={release}
			onPointerUp={release}
			onPointerCancel={release}
		>
			{stick && (
				<div className="ti-stick" style={{ left: stick.x, top: stick.y }}>
					<span
						style={{
							transform: 'translate(' + stick.dx + 'px,' + stick.dy + 'px)',
						}}
					/>
				</div>
			)}
		</div>
	);
}
