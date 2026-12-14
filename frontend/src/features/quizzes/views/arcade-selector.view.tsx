import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { ARCADE_MESSAGES as M, TAKE_QUIZ_MESSAGES } from '../configurations/messages.const';
import { games, type arcadeOptions } from '../utils/arcade.utility';

type Options = ReturnType<typeof arcadeOptions>;

export function ArcadeSelectorView({
	title,
	options,
	onExit,
	onStart,
}: {
	title: string;
	options: Options;
	onExit: () => void;
	onStart: (option: Options[number]) => void;
}) {
	const [mode, setMode] = useState(options[0].mode);
	const selected = options.find((option) => option.mode === mode) ?? options[0];
	return (
		<div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 text-text-primary">
			<Button variant="ghost" className="min-h-11" onClick={onExit}>
				{TAKE_QUIZ_MESSAGES.exit}
			</Button>
			<h1 className="wrap-anywhere text-2xl font-semibold">{title}</h1>
			<fieldset className="min-w-0">
				<legend className="mb-3 font-medium">{M.choose}</legend>
				<div className="grid gap-3 sm:grid-cols-2">
					{options.map((option) => (
						<Button
							key={option.mode}
							variant={option === selected ? 'default' : 'outline'}
							aria-pressed={option === selected}
							className="flex-col items-start gap-1 py-3 text-left"
							onClick={() => setMode(option.mode)}
						>
							<strong>{M.names[option.mode]}</strong>
							<span>{M.coverage(option.coverage, option.rounds.length)}</span>
						</Button>
					))}
				</div>
			</fieldset>
			{selected.coverage > 0 && (
				<details key={selected.mode} open className="space-y-3">
					<summary className="min-h-11 cursor-pointer py-2 font-semibold">
						{M.help}
					</summary>
					{games
						.filter((game) => selected.rounds.includes(game))
						.map((game) => (
							<div key={game}>
								<h2 className="font-semibold">{M.names[game]}</h2>
								<p>{M.instructions[game]}</p>
								<p className="mt-1 text-text-secondary">{M.examples[game]}</p>
							</div>
						))}
				</details>
			)}
			<Button className="min-h-11" onClick={() => onStart(selected)}>
				{M.start}
			</Button>
		</div>
	);
}
