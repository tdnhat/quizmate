const $ = (selector) => document.querySelector(selector);
const board = $('#board'),
	notice = $('#notice'),
	submit = $('#confirm');
const tabs = [...document.querySelectorAll('nav button')];
const games = [
	[
		'Geography',
		'Connect each country to its capital.',
		'Drag a line or select a country, then a city. Select a linked city to unlink it.',
	],
	[
		'Science',
		'Order the stages of a butterfly’s life.',
		'Drag a stage, select two positions or use the arrow buttons.',
	],
	[
		'Math',
		'Which number is prime?',
		'Swipe on the track, use ← → or choose a gate. Confirm to cross.',
	],
	[
		'Biology',
		'Which animals are mammals?',
		'Select an animal, then a category. Select it again to change its category.',
	],
	[
		'Vocabulary',
		'What planet do we live on?',
		'Choose tiles to build the word. Select a placed tile to return it.',
	],
	[
		'Computing',
		'Find three matching pairs.',
		'Turn over two cards. Match each abbreviation to its meaning.',
	],
	[
		'Shared device · Three players',
		'Team Relay',
		'Take one turn each. Confirm your choice and pass the device to the next player.',
	],
	[
		'Shared device · Two players',
		'Knowledge Rescue',
		'Describe the term without naming it. Hide it before passing the device. Your partner chooses a process.',
	],
];
let practice;
const countries = ['Vietnam', 'Japan', 'France', 'Egypt'];
const cities = ['Tokyo', 'Cairo', 'Hanoi', 'Paris'];
const stages = ['Egg', 'Caterpillar', 'Chrysalis', 'Butterfly'];
const gates = [9, 7, 6];
let mode,
	links,
	source,
	order,
	lane,
	drag,
	done,
	stopTrack = () => {};
const name = (button, text) => button.setAttribute('aria-label', text);
function start(index) {
	stopTrack();
	stopTrack = () => {};
	practice = undefined;
	mode = index;
	done = false;
	drag = null;
	links = Array(4).fill(null);
	source = lane = null;
	order = [3, 1, 0, 2];
	tabs.forEach((button, i) => button.setAttribute('aria-pressed', i === mode));
	[$('#topic').textContent, $('h1').textContent, $('#hint').textContent] = games[index];
	notice.textContent = '';
	submit.textContent = 'Confirm';
	submit.disabled = true;
	$('details').hidden = mode !== 2;
	board.className = mode === 0 ? 'pairs' : '';
	if (mode >= 3) {
		board.replaceChildren();
		practice = [sortRush, wordForge, memoryGarden, teamRelay, knowledgeRescue][mode - 3](
			board,
			notice,
			submit,
		);
	} else if (mode === 0) {
		board.innerHTML =
			countries
				.map(
					(country, i) =>
						`<button data-grab="${i}">${country}</button><button data-city="${i}">${cities[i]}</button>`,
				)
				.join('') + '<svg aria-hidden="true"></svg>';
		updatePairs();
	} else if (mode === 1) {
		sequence();
		submit.disabled = false;
	} else {
		board.innerHTML =
			'<div class="gates">' +
			gates
				.map((n, i) => `<button data-lane="${i}" aria-pressed="false">${n}</button>`)
				.join('') +
			'</div><div id="track" aria-hidden="true"></div>';
		stopTrack = runTrack($('#track'), () => ({ lane, done }));
	}
}
function lines(pointer) {
	const box = board.getBoundingClientRect();
	const svg = $('svg');
	svg.replaceChildren();
	links.forEach((city, i) => {
		const from = board.children[2 * i].getBoundingClientRect();
		const to = city === null ? null : board.children[2 * city + 1].getBoundingClientRect();
		const moving = pointer && i === drag.index;
		if (!moving && !to) return;
		const line = document.createElementNS(svg.namespaceURI, 'line');
		const x = moving ? pointer.clientX : to.left;
		const y = moving ? pointer.clientY : to.top + to.height / 2;
		for (const [key, value] of Object.entries({
			x1: from.right - box.left,
			y1: from.top + from.height / 2,
			x2: x - box.left,
			y2: y - box.top,
			stroke: '#167564',
			'stroke-width': 3,
		}))
			line.setAttribute(key, value);
		svg.append(line);
	});
}
new ResizeObserver(() => {
	if (mode === 0) lines();
}).observe(board);
function updatePairs(message = '') {
	links.forEach((city, i) => {
		const left = board.children[2 * i],
			right = board.children[2 * i + 1];
		left.setAttribute('aria-pressed', source === i);
		name(left, countries[i] + (city === null ? '' : ', linked to ' + cities[city]));
		const owner = links.indexOf(i);
		name(right, cities[i] + (owner < 0 ? '' : ', linked to ' + countries[owner]));
		right.classList.toggle('picked', owner >= 0);
	});
	lines();
	submit.disabled = links.includes(null);
	notice.textContent = message + ' ' + links.filter((x) => x !== null).length + '/4 linked';
}
function pair(city) {
	const owner = links.indexOf(city);
	if (owner >= 0) links[owner] = null;
	let message = owner >= 0 ? countries[owner] + ' unlinked. ' : '';
	if (source !== null) {
		links[source] = city;
		message += countries[source] + ' → ' + cities[city] + '.';
	} else if (owner < 0) message = 'Choose a country first.';
	source = null;
	updatePairs(message);
}
function sequence() {
	source = null;
	board.innerHTML = order
		.map(
			(id, i) =>
				`<div class="row" data-row="${i}">
      <button data-grab="${i}" aria-pressed="false">${i + 1}. ${stages[id]}</button>
      <button data-step="-1" aria-label="Move ${stages[id]} up" ${i === 0 ? 'disabled' : ''}>↑</button>
      <button data-step="1" aria-label="Move ${stages[id]} down" ${i === 3 ? 'disabled' : ''}>↓</button>
    </div>`,
		)
		.join('');
}
function move(from, to, step) {
	const [id] = order.splice(from, 1);
	order.splice(to, 0, id);
	sequence();
	const row = board.children[to];
	(row.querySelector(`[data-step="${step}"]:enabled`) || row.firstElementChild).focus();
	notice.textContent = stages[id] + ' moved to position ' + (to + 1);
}
function steer(i) {
	lane = Math.max(0, Math.min(2, i));
	document
		.querySelectorAll('[data-lane]')
		.forEach((button, j) => button.setAttribute('aria-pressed', j === lane));
	notice.textContent = 'Selected gate ' + gates[lane];
	submit.disabled = false;
}
document.onkeydown = (e) => {
	if (
		mode !== 2 ||
		done ||
		e.target.matches('select') ||
		!['ArrowLeft', 'ArrowRight'].includes(e.key)
	)
		return;
	e.preventDefault();
	steer((lane ?? 1) + (e.key === 'ArrowLeft' ? -1 : 1));
};
board.onclick = (e) => {
	if (done || mode >= 3) return;
	const { grab, city, step, lane: gate } = e.target.dataset;
	if (gate !== undefined) steer(+gate);
	if (city !== undefined) pair(+city);
	if (grab !== undefined && mode === 0) {
		source = source === +grab ? null : +grab;
		updatePairs(source === null ? '' : countries[source] + ' selected.');
	}
	if (step) {
		const i = +e.target.parentElement.dataset.row;
		move(i, i + Number(step), step);
	}
	if (grab !== undefined && mode === 1) {
		if (source === null) {
			source = +grab;
			e.target.setAttribute('aria-pressed', true);
			notice.textContent = 'Select a destination stage.';
		} else move(source, +grab);
	}
};
board.onpointerdown = (e) => {
	if (done || !e.isPrimary || e.button !== 0) return;
	const grab = e.target.dataset.grab;
	if (grab === undefined && !e.target.closest('#track')) return;
	drag = { index: +grab, x: e.clientX, y: e.clientY };
};
board.onpointermove = (e) => {
	if (
		!drag ||
		!e.isPrimary ||
		!(e.buttons & 1) ||
		Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7
	)
		return;
	board.setPointerCapture(e.pointerId);
	drag.moving = true;
	if (mode === 0) lines(e);
	if (mode === 1) {
		const row = document.elementFromPoint(e.clientX, e.clientY)?.closest('.row');
		for (const item of board.children)
			item.firstElementChild.classList.toggle('picked', item === row);
	}
};
board.onpointercancel = () => {
	drag = null;
	if (mode === 0) lines();
	if (mode === 1) {
		source = null;
		sequence();
	}
};
window.addEventListener('pointerup', (e) => {
	if (!e.isPrimary) return;
	const previous = drag;
	drag = null;
	if (!previous?.moving || done) return;
	const target = document.elementFromPoint(e.clientX, e.clientY);
	if (mode === 0) {
		source = previous.index;
		if (target?.dataset.city !== undefined) pair(+target.dataset.city);
		else updatePairs();
	} else if (mode === 1) {
		const row = target?.closest('.row');
		if (row) move(previous.index, +row.dataset.row);
		else sequence();
	} else if (Math.abs(e.clientX - previous.x) > 24)
		steer((lane ?? 1) + Math.sign(e.clientX - previous.x));
});
submit.onclick = () => {
	if (done) {
		start((mode + 1) % games.length);
		tabs[mode].focus();
		return;
	}
	const review = practice?.();
	if (review === null) return; // Team games have more turns before review.
	done = true;
	board.querySelectorAll('button').forEach((button) => (button.disabled = true));
	if (practice) notice.textContent = review;
	else {
		const expected = [[2, 0, 3, 1], [0, 1, 2, 3], [1]][mode];
		const answer = [links, order, [lane]][mode];
		const correct = expected.every((id, i) => id === answer[i]);
		notice.textContent =
			(correct ? 'Correct! ' : 'Review: ') +
			[
				countries.map((country, i) => country + ' → ' + cities[expected[i]]).join(' · '),
				stages.join(' → '),
				'7 has exactly two positive divisors, 1 and 7.',
			][mode];
	}
	submit.textContent = 'Next: ' + tabs[(mode + 1) % games.length].textContent;
};
tabs.forEach(
	(button, i) =>
		(button.onclick = () => {
			if (mode !== i) start(i);
		}),
);
$('#reset').onclick = () => start(mode);
start(0);
