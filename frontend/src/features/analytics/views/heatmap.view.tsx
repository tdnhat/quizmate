import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { EmptyState } from '@/shared/ui/empty-state';
import { formatPoints } from '@/lib/format';
import { Button } from '@/shared/ui/button';
import type {
	ClassHeatmapResponse,
	HeatmapTopicResponse,
} from '../models/response/class-heatmap.response';
import { M } from '../configurations/messages.const';
import { tableStyle } from './skills.view';

const tones = [
	'bg-mastery-1 text-mastery-low',
	'bg-mastery-2 text-mastery-low',
	'bg-mastery-3 text-mastery-low',
	'bg-mastery-4 text-mastery-high',
	'bg-mastery-5 text-mastery-high',
];
function tone(score: number) {
	return tones[Math.min(4, Math.max(0, Math.floor(score / 20)))];
}
export function HeatmapView({
	data,
	assign,
}: {
	data: ClassHeatmapResponse;
	assign?: (t: HeatmapTopicResponse) => void;
}) {
	if (!data.topics.length || !data.students.length)
		return (
			<EmptyState
				variant="none-yet"
				title={!data.students.length ? M.emptyRoster : M.emptyClass}
				description={!data.students.length ? M.rosterHint : M.classHint}
			/>
		);
	return (
		<>
			{!!data.weakestTopics.length && (
				<p>
					<strong>{M.weak}</strong>{' '}
					{data.weakestTopics
						.map((t) => t.topicName + ' (' + formatPoints(t.averageMastery) + '%)')
						.join(' · ')}
				</p>
			)}
			<div
				role="region"
				aria-label={M.heatmap}
				tabIndex={0}
				className="max-h-[65dvh] max-w-full overflow-auto scroll-pl-36 rounded-md border border-border-default"
			>
				<table className={tableStyle}>
					<caption className="p-3 text-left">{M.legend}</caption>
					<thead className="sticky top-0 z-10 bg-surface">
						<tr>
							<th scope="col" className="sticky left-0 z-10 bg-surface">
								{M.student}
							</th>
							{data.topics.map((t) => (
								<th key={t.topicId} scope="col" className="min-w-48">
									<div className="space-y-2">
										<p>{t.topicName}</p>
										<p className="font-normal">
											{M.average} {formatPoints(t.averageMastery)}%
										</p>
										{assign && (
											<Button
												variant="outline"
												size="sm"
												aria-label={M.remedial + ' · ' + t.topicName}
												onClick={() => assign(t)}
											>
												{M.remedial}
											</Button>
										)}
									</div>
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{data.students.map((s) => {
							const cells = new Map(s.cells.map((c) => [c.topicId, c]));
							return (
								<tr key={s.studentId}>
									<th
										className="sticky left-0 min-w-24 max-w-32 wrap-anywhere bg-surface"
										scope="row"
									>
										{s.displayName || s.userName}
									</th>
									{data.topics.map((t) => {
										const cell = cells.get(t.topicId);
										return !cell || cell.masteryScore === null ? (
											<td
												key={t.topicId}
												className="mastery-missing text-text-secondary"
											>
												{M.noData}
											</td>
										) : (
											<td key={t.topicId} className={tone(cell.masteryScore)}>
												<Tooltip toggleable delay={250}>
													<TooltipTrigger>
														<button
															type="button"
															className="min-h-11 w-full cursor-pointer rounded-control px-2 py-1 tabular-nums hover:underline focus-visible:outline-2 focus-visible:outline-current"
															aria-label={[
																s.displayName || s.userName,
																t.topicName,
																formatPoints(cell.masteryScore) +
																	'%',
																M.attempts +
																	' ' +
																	cell.totalAttempted,
															].join(' · ')}
														>
															<strong>
																{formatPoints(cell.masteryScore)}%
															</strong>
															<span className="block">
																{M.attempts} {cell.totalAttempted}
															</span>
														</button>
													</TooltipTrigger>
													<TooltipContent className="max-w-64 wrap-anywhere">
														{s.displayName || s.userName} ·{' '}
														{t.topicName}
														<span className="block">
															{formatPoints(cell.masteryScore)}% ·{' '}
															{M.attempts} {cell.totalAttempted}
														</span>
													</TooltipContent>
												</Tooltip>
											</td>
										);
									})}
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</>
	);
}
