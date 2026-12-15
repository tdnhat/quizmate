import type { Options } from './island';
const themes = [
	[60, 64, 67, 72, 69, 67, 64, 62],
	[57, 60, 64, 67, 64, 72, 67, 60],
	[62, 65, 69, 72, 74, 69, 65, 64],
	[52, 59, 55, 62, 59, 67, 55, 59],
	[60, 67, 72, 76, 79, 74, 72, 67],
];
// Synthesize short voices on demand. A single context belongs to the mounted game.
export class Soundtrack {
	private context?: AudioContext;
	private timer?: number;
	private step = 0;
	constructor(public options: Options) {}
	play(level: number) {
		this.stop();
		if (!window.AudioContext) return;
		this.context ??= new AudioContext();
		void this.context.resume().catch(() => {});
		this.step = 0;
		this.timer = window.setInterval(() => {
			const n = this.step++;
			const note = themes[level][n % 8];
			this.tone(note, 0.68, 'music');
			if (n % 4 === 0) this.tone(note - 12, 1.6, 'music');
			if (n % 3 === 0)
				this.tone([88, 95, 48, 82, 55][level], 0.55, 'ambient', n % 2 ? 4 : -5);
		}, [350, 305, 420, 465, 325][level]);
	}
	private tone(note: number, duration: number, channel: 'music' | 'sfx' | 'ambient', slide = 0) {
		const ctx = this.context;
		if (!ctx || this.options.mute || !this.options[channel]) return;
		const voice = ctx.createOscillator(),
			gain = ctx.createGain(),
			t = ctx.currentTime;
		voice.type = channel === 'music' ? 'triangle' : 'sine';
		const hz = 440 * 2 ** ((note - 69) / 12);
		voice.frequency.setValueAtTime(hz, t);
		voice.frequency.exponentialRampToValueAtTime(hz * 2 ** (slide / 12), t + duration);
		gain.gain.setValueAtTime(0.0001, t);
		gain.gain.exponentialRampToValueAtTime(this.options[channel] * 0.0014, t + 0.018);
		gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
		voice.connect(gain).connect(ctx.destination);
		voice.start();
		voice.stop(t + duration);
	}
	effect(type: 'step' | 'get' | 'fail' | 'alarm' | 'win' | 'dash') {
		const notes = { step: 32, get: 79, fail: 53, alarm: 72, win: 84, dash: 60 };
		this.tone(
			notes[type],
			type === 'step' ? 0.06 : type === 'win' ? 0.8 : 0.24,
			'sfx',
			type === 'fail' ? -9 : type === 'step' ? -3 : 7,
		);
		if (type === 'win') this.tone(76, 0.9, 'sfx', 7);
	}
	stop() {
		window.clearInterval(this.timer);
		if (this.context?.state === 'running') void this.context.suspend().catch(() => {});
	}
	destroy() {
		window.clearInterval(this.timer);
		const context = this.context;
		this.context = undefined;
		if (context && context.state !== 'closed') void context.close().catch(() => {});
	}
}
