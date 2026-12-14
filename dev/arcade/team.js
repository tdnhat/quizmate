// Shared-device rehearsal only. All prompts and solutions are local fixtures.
function teamRelay(root, status, confirm) {
	return teamTurns(
		root,
		status,
		confirm,
		[
			{
				prompt: 'Which planet is closest to the Sun?',
				choices: ['Venus', 'Mercury', 'Mars'],
				answer: 1,
			},
			{
				prompt: 'Which planet has the Great Red Spot?',
				choices: ['Jupiter', 'Uranus', 'Venus'],
				answer: 0,
			},
			{
				prompt: 'Which planet is called the Red Planet?',
				choices: ['Mercury', 'Saturn', 'Mars'],
				answer: 2,
			},
		],
		false,
	);
}

function knowledgeRescue(root, status, confirm) {
	return teamTurns(
		root,
		status,
		confirm,
		[
			{
				prompt: 'Evaporation',
				choices: ['Gas becomes liquid', 'Liquid becomes gas'],
				answer: 1,
			},
			{
				prompt: 'Freezing',
				choices: ['Liquid becomes solid', 'Solid becomes liquid', 'Gas becomes solid'],
				answer: 0,
			},
			{
				prompt: 'Condensation',
				choices: [
					'Solid becomes gas',
					'Liquid becomes gas',
					'Gas becomes liquid',
					'Gas becomes solid',
				],
				answer: 2,
			},
		],
		true,
	);
}

function teamTurns(root, status, confirm, rounds, rescue) {
	const players = rescue ? ['A', 'B'] : ['A', 'B', 'C'];
	const responses = [];
	const progress = document.createElement('ol');
	progress.className = 'team-progress';
	progress.setAttribute('aria-label', rescue ? 'Bridge segments' : 'Checkpoints');
	const steps = rounds.map((_, index) => {
		const step = document.createElement('li');
		step.textContent = String(index + 1);
		progress.append(step);
		return step;
	});
	const panel = document.createElement('div');
	root.append(progress, panel);
	let selected = null;

	function screen(title) {
		const heading = document.createElement('h2');
		heading.textContent = title;
		heading.tabIndex = -1;
		panel.replaceChildren(heading);
		heading.focus();
		status.textContent = '';
	}

	function handoff(player, action) {
		screen('Pass to player ' + player);
		card(panel, 'Ready · Player ' + player, action);
	}

	function choose(player, solo = false) {
		const round = rounds[responses.length];
		screen(
			solo
				? 'Solo match · ' + round.prompt
				: 'Player ' + player + ' · ' + (rescue ? 'Which process fits?' : round.prompt),
		);
		const options = grid(panel, 'Choices');
		const buttons = round.choices.map((label, index) => {
			const button = card(options, label, () => {
				selected = index;
				buttons.forEach((item, i) => item.setAttribute('aria-pressed', i === index));
				status.textContent = 'Selected ' + label;
				confirm.disabled = false;
			});
			button.setAttribute('aria-pressed', false);
			return button;
		});
		if (solo) return;
		card(panel, rescue ? 'Partner absent · Show term' : 'Skip absent player', () => {
			selected = null;
			confirm.disabled = true;
			if (rescue) {
				choose(player, true);
			} else {
				handoff(next(player), () => choose(next(player)));
			}
		});
	}

	function next(player) {
		return players[(players.indexOf(player) + 1) % players.length];
	}

	function turn() {
		const index = responses.length;
		const player = players[index % players.length];
		steps[index].setAttribute('aria-current', 'step');
		handoff(player, () => {
			if (!rescue) return choose(player);
			screen('Player ' + player + ' · ' + rounds[index].prompt);
			card(panel, 'Hide term and pass', () =>
				handoff(next(player), () => choose(next(player))),
			);
			card(panel, 'Play this pair solo', () => choose(player, true));
		});
	}
	turn();
	return () => {
		if (selected === null) return null;
		const step = steps[responses.length];
		step.removeAttribute('aria-current');
		step.textContent += ' ✓';
		responses.push(selected);
		selected = null;
		if (responses.length < rounds.length) {
			confirm.disabled = true;
			turn();
			return null;
		}
		screen('Team review');
		let correct = 0;
		rounds.forEach(({ prompt, choices, answer }, index) => {
			const row = document.createElement('p');
			const choice = responses[index];
			if (choice === answer) correct++;
			row.textContent =
				prompt +
				' → ' +
				choices[choice] +
				(choice === answer ? ' ✓' : ' · Correct answer: ' + choices[answer]);
			panel.append(row);
		});
		return correct + ' of ' + rounds.length + ' correct.';
	};
}
