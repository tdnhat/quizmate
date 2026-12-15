import { Link } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { Play, Star } from '@/shared/icons';
import { ARCADE_MESSAGES as M } from '../configurations/messages.const';
import { useTreasureProgress } from '../hooks/arcade.queries';
import { levels } from '../games/treasure-island/island';
import './treasure-cover.css';

export function TreasureCover() {
	const { data, isError } = useTreasureProgress();
	const completed = data?.stars.filter(Boolean).length ?? 0;
	const stars =
		data?.stars.reduce(
			(total, mask) => total + [1, 2, 4].filter((bit) => mask & bit).length,
			0,
		) ?? 0;
	return (
		<Link to={APP_ROUTES.treasureIsland} className="treasure-cover">
			<div className="treasure-copy">
				<span className="treasure-byline">{M.originals}</span>
				<h2>
					Treasure <em>Island</em>
				</h2>
				<p>{M.treasureIntro}</p>
				<span className="treasure-play">
					<Play aria-hidden="true" size={18} fill="currentColor" />
					{M.openGame}
				</span>
			</div>
			{isError ? (
				<span className="treasure-save">{M.cloudError}</span>
			) : data && (data.run || completed > 0) ? (
				<div className="treasure-save">
					<span>
						{data.run
							? M.savedIsland(data.run.level + 1)
							: M.islands(completed, levels.length)}
					</span>
					<span
						className="treasure-trail"
						aria-label={M.islands(completed, levels.length)}
						role="img"
					>
						{levels.map(({ name }, i) => (
							<i
								key={name}
								className={data.stars[i] ? 'cleared' : ''}
								aria-current={data.run?.level === i ? 'step' : undefined}
							/>
						))}
					</span>
					<span className="inline-flex items-center gap-1">
						<Star size={16} aria-hidden="true" fill="#ffce4a" color="#ffce4a" />
						{M.stars(stars, levels.length * 3)}
					</span>
				</div>
			) : null}
		</Link>
	);
}
