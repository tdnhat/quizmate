import { formatPoints } from '@/lib/format';
import { Button } from '@/shared/ui/button';
import type { Heatmap, Topic } from '../models/analytics';
import { M } from '../configurations/messages.const';
import { tableStyle } from './skills.view';

function tone(score: number) {
	return score < 60
		? 'bg-danger-subtle text-danger-foreground'
		: score >= 80
			? 'bg-success-subtle text-success-foreground'
			: 'bg-surface-muted text-text-primary';
}
export function HeatmapView({ data, assign }: { data: Heatmap; assign?: (t: Topic) => void }) {
	if (!data.topics.length || !data.students.length) return <p>{M.emptyClass}</p>;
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
				className="max-h-[65dvh] overflow-auto rounded-md border border-border-default"
			>
				<table className={tableStyle}>
					<caption className="p-3 text-left">{M.legend}</caption>
					<thead className="sticky top-0 z-10 bg-surface">
						<tr>
							<th scope="col" className="sticky left-0 bg-surface">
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
										className="sticky left-0 max-w-44 break-words bg-surface"
										scope="row"
									>
										{s.displayName || s.userName}
									</th>
									{data.topics.map((t) => {
										const cell = cells.get(t.topicId);
										return !cell || cell.masteryScore === null ? (
											<td key={t.topicId}>{M.noData}</td>
										) : (
											<td key={t.topicId} className={tone(cell.masteryScore)}>
												<strong>{formatPoints(cell.masteryScore)}%</strong>
												<div>
													{M.attempts} {cell.totalAttempted}
												</div>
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
