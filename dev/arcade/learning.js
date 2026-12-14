// Standalone fixtures only. Return a review function for the lab's Confirm action.
function grid(root, label, tiles = false) {
	const group = document.createElement('div');
	group.className = tiles ? 'practice-grid tiles' : 'practice-grid';
	group.setAttribute('role', 'group');
	group.setAttribute('aria-label', label);
	root.append(group);
	return group;
}

function card(group, text, action) {
	const button = document.createElement('button');
	button.textContent = text;
	button.onclick = action;
	group.append(button);
	return button;
}

function sortRush(root, status, confirm) {
	const animals = ['Whale', 'Shark', 'Bat', 'Penguin', 'Otter', 'Frog'];
	const groups = ['Mammal', 'Other'];
	const expected = [0, 1, 0, 1, 0, 1];
	const choices = animals.map(() => null);
	const tray = grid(root, 'Animals');
	const bins = grid(root, 'Categories');
	let selected;
	const cards = animals.map((animal, index) =>
		card(tray, animal, () => {
			selected = index;
			cards.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
			bins.querySelectorAll('button').forEach((button) => (button.disabled = false));
			status.textContent = 'Choose a category for ' + animal + '.';
		}),
	);
	groups.forEach((label, group) => {
		card(bins, label, () => {
			choices[selected] = group;
			const placed = animals[selected] + ' → ' + label;
			cards[selected].textContent = placed;
			cards[selected].setAttribute('aria-pressed', false);
			bins.querySelectorAll('button').forEach((button) => (button.disabled = true));
			const remaining = choices.filter((choice) => choice === null).length;
			status.textContent = placed + '. ' + remaining + ' left.';
			confirm.disabled = remaining > 0;
			if (remaining) cards[choices.indexOf(null)].focus();
			else confirm.focus();
		}).disabled = true;
	});
	return () => {
		const errors = animals.filter((_, i) => choices[i] !== expected[i]);
		return errors.length
			? 'Review: ' +
					errors
						.map((animal) => animal + ' → ' + groups[expected[animals.indexOf(animal)]])
						.join(' · ')
			: 'Correct! All six sorted.';
	};
}

function wordForge(root, status, confirm) {
	const solution = 'EARTH';
	const letters = [3, 2, 0, 4, 1].map((index) => solution[index]);
	const answer = grid(root, 'Your word', true);
	const tray = grid(root, 'Letter tiles', true);
	const order = [];
	const tiles = letters.map((letter, index) =>
		card(tray, letter, () => {
			order.push(index);
			draw();
			(tiles.find((button) => !button.disabled) ?? confirm).focus();
		}),
	);
	function draw() {
		answer.replaceChildren();
		order.forEach((id, position) => {
			const button = card(answer, letters[id], () => {
				order.splice(position, 1);
				draw();
				tiles[id].focus();
			});
			button.setAttribute(
				'aria-label',
				'Remove ' + letters[id] + ' at position ' + (position + 1),
			);
		});
		tiles.forEach((button, id) => (button.disabled = order.includes(id)));
		confirm.disabled = order.length !== letters.length;
		status.textContent = 'Your word: ' + (order.map((id) => letters[id]).join(' ') || 'empty');
	}
	draw();
	return () =>
		(order.map((id) => letters[id]).join('') === solution ? 'Correct! ' : 'Review: ') +
		solution;
}

function memoryGarden(root, status, confirm) {
	const faces = [
		'CPU',
		'Random access memory',
		'Solid state drive',
		'RAM',
		'Central processing unit',
		'SSD',
	];
	const partners = [4, 3, 5, 1, 0, 2];
	const garden = grid(root, 'Memory cards');
	let open = [];
	let pairs = 0;
	const cards = faces.map((face, index) =>
		card(garden, 'Card ' + (index + 1), () => {
			if (open.length === 2) {
				for (const id of open) cards[id].textContent = 'Card ' + (id + 1);
				open = [];
			}
			if (open.includes(index)) return;
			cards[index].textContent = face;
			open.push(index);
			status.textContent = face + '. Choose another card.';
			if (open.length < 2) return;
			if (partners[index] !== open[0]) {
				status.textContent = 'Try again. Choose a card to begin a new pair.';
				return;
			}
			for (const id of open) {
				cards[id].textContent = '✓ ' + faces[id];
				cards[id].className = 'matched';
				cards[id].disabled = true;
			}
			open = [];
			pairs++;
			status.textContent = pairs + ' of 3 pairs found.';
			confirm.disabled = pairs !== 3;
			(cards.find((button) => !button.disabled) ?? confirm).focus();
		}),
	);
	return () => 'All three pairs found!';
}
