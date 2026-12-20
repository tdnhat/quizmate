import { ARCADE_MESSAGES as M } from '../configurations/messages.const';

const labels = M.achievements;
const goals = [
	[1, labels.clear],
	[2, labels.coins],
	[4, labels.perfect],
] as const;

export function IslandAchievements({ mask }: { mask: number }) {
	const count = goals.filter(([bit]) => mask & bit).length;
	return (
		<div className="space-y-2">
			<p>{labels.title} · {M.stars(count, goals.length)}</p>
			<ul className="space-y-1 text-left text-sm">
				{goals.map(([bit, label]) => {
					const earned = Boolean(mask & bit);
					return (
						<li key={bit} className="flex items-center gap-2 rounded-control bg-surface-muted p-2">
							<span aria-hidden="true" className="text-xl text-brand-on-subtle">
								{earned ? '★' : '☆'}
							</span>
							<span className="min-w-0 flex-1">{label}</span>
							<span className={earned ? 'text-brand-on-subtle' : 'text-text-secondary'}>
								{earned ? labels.earned : labels.pending}
							</span>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
