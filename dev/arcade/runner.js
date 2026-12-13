// The same pixel scene drives both backends. No network requests until Phaser is selected.
function runTrack(host, state) {
	const select = document.querySelector('select');
	const measure = document.querySelector('#measure');
	const output = document.querySelector('output');
	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	let dispose = () => {},
		generation = 0,
		samples,
		began,
		crossing;
	function cancel(message) {
		samples = null;
		output.textContent = message;
		measure.disabled = true;
	}
	function visibility() {
		if (samples && document.hidden) {
			cancel('Interrupted. Keep this tab visible and start again.');
			measure.disabled = false;
		}
	}
	document.addEventListener('visibilitychange', visibility);
	measure.onclick = () => {
		samples = Array(60).fill(0);
		began = performance.now();
		measure.disabled = true;
		output.textContent = 'Measuring…';
	};
	function frame(rect) {
		const now = performance.now();
		if (samples) {
			const s = Math.floor((now - began) / 1000);
			if (s < 60) {
				if (!samples[s]) output.textContent = 'Measuring ' + (s + 1) + '/60 s';
				samples[s]++;
			} else {
				const good = samples.filter((n) => n >= 30).length;
				cancel(
					select.value +
						': ' +
						good +
						'/60 seconds at 30+ FPS. ' +
						(good >= 57 ? 'Frame target met.' : 'Below target.'),
				);
				const entry = document.createElement('li');
				entry.textContent = output.textContent;
				document.querySelector('#history').prepend(entry);
				output.textContent = 'Measurement complete.';
				measure.disabled = false;
			}
		}
		const { lane, done } = state();
		if (done && !crossing) crossing = now;
		const t = reduced.matches ? 0 : now / 1000;
		rect(0, 0, 600, 300, 0x143e45);
		for (let i = 0; i < 3; i++) {
			const x = i * 200;
			rect(x + 5, 0, 190, 300, lane === i ? 0x226c66 : 0x1a5057);
			rect(x + 5, 0, 190, 9, lane === i ? 0xffcd60 : 0x8ad5bc);
			for (let j = 0; j < 7; j++) {
				const y = Math.floor((j * 50 + t * 105) % 350) - 30;
				rect(x + 16, y, 5, 22, 0x88c9b7);
				rect(x + 179, y, 5, 22, 0x88c9b7);
			}
		}
		const x = 100 + 200 * (lane ?? 1);
		const y = done
			? 210 - 180 * (reduced.matches ? 1 : Math.min(1, (now - crossing) / 480))
			: 210;
		const stride = Math.round(Math.sin(t * 13) * 8);
		rect(x - 34, y + 34, 68, 8, 0x143e45);
		rect(x - 18, y + 12 + stride, 14, 19, 0xffb950);
		rect(x + 5, y + 12 - stride, 14, 19, 0xffb950);
		rect(x - 24, y - 15, 48, 36, 0xf16b45);
		rect(x - 34, y - 8 - stride, 10, 22, 0xffce73);
		rect(x + 24, y - 8 + stride, 10, 22, 0xffce73);
		rect(x - 27, y - 47, 54, 37, 0xffcf65);
		rect(x - 20, y - 39, 40, 17, 0x132f42);
		rect(x - 13, y - 36, 7, 9, 0xe5fff4);
		rect(x + 6, y - 36, 7, 9, 0xe5fff4);
		rect(x - 10, y - 3, 20, 9, 0xffedbc);
	}
	function load() {
		const ticket = ++generation;
		dispose();
		host.replaceChildren();
		cancel('');
		if (select.value === 'Canvas') {
			const canvas = document.createElement('canvas');
			canvas.width = 600;
			canvas.height = 300;
			host.append(canvas);
			const ctx = canvas.getContext('2d');
			const rect = (x, y, w, h, c) => {
				ctx.fillStyle = '#' + c.toString(16).padStart(6, '0');
				ctx.fillRect(x, y, w, h);
			};
			let id;
			function tick() {
				frame(rect);
				id = requestAnimationFrame(tick);
			}
			tick();
			dispose = () => cancelAnimationFrame(id);
			measure.disabled = false;
			return;
		}
		function launch() {
			if (ticket !== generation) return;
			let graphics;
			const game = new Phaser.Game({
				type: Phaser.CANVAS,
				parent: host,
				width: 600,
				height: 300,
				audio: { noAudio: true },
				input: { keyboard: false, mouse: false, touch: false },
				scene: {
					create() {
						graphics = this.add.graphics();
						if (ticket === generation) {
							measure.disabled = false;
							output.textContent = '';
						}
					},
					update() {
						if (ticket !== generation) return;
						graphics.clear();
						frame((x, y, w, h, c) => graphics.fillStyle(c).fillRect(x, y, w, h));
					},
				},
			});
			dispose = () => game.destroy(true);
		}
		if (window.Phaser) return launch();
		output.textContent = 'Loading Phaser…';
		const script = document.createElement('script');
		script.src = 'https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js';
		script.onload = launch;
		script.onerror = () => {
			if (ticket !== generation) return;
			select.value = 'Canvas';
			load();
			output.textContent = 'Phaser unavailable. Using Canvas. Check your connection.';
		};
		document.head.append(script);
	}
	select.onchange = load;
	load();
	return () => {
		generation++;
		dispose();
		document.removeEventListener('visibilitychange', visibility);
		select.onchange = measure.onclick = null;
		cancel('');
	};
}
