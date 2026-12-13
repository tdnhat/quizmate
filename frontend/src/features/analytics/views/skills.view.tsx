import { formatDateTime, formatPoints } from '@/lib/format';
import type { SkillMap, Mistake } from '../models/analytics';
import { M } from '../configurations/messages.const';
export const tableStyle =
	'w-full text-left text-sm [&_th]:p-3 [&_td]:p-3 [&_tr]:border-b [&_tr]:border-border-default';
export function SkillsView({ data, topic }: { data: SkillMap; topic?: number }) {
	const rows = data.items.filter((s) => !topic || s.topicId === topic);
	if (!rows.length)
		return data.hasPendingAnalytics ? null : <p>{data.hasAttempts ? M.noTopics : M.empty}</p>;
	return (
		<>
			{!topic && (
				<p className="text-lg font-semibold">
					{M.overall} {formatPoints(data.overallMastery)}%
				</p>
			)}
			<div className="overflow-x-auto" tabIndex={0} role="region" aria-label={M.map}>
				<table className={tableStyle}>
					<thead>
						<tr>
							{[M.topic, M.level, M.score, M.correct, M.date].map((label) => (
								<th key={label} scope="col">
									{label}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{rows.map((s) => {
							const same = (other: typeof s) =>
								other.topicId === s.topicId &&
								other.cognitiveLevel === s.cognitiveLevel;
							return (
								<tr key={s.topicId + '-' + s.cognitiveLevel}>
									<th scope="row">
										{s.topicName}
										<div className="font-normal">{s.subjectName}</div>
									</th>
									<td>{s.cognitiveLevel}</td>
									<td>
										{formatPoints(s.masteryScore)}%
										<div>
											{data.strengths.some(same)
												? M.strength
												: data.weaknesses.some(same)
													? M.weakness
													: null}
										</div>
									</td>
									<td>
										{s.totalCorrect} / {s.totalAttempted}
									</td>
									<td>{formatDateTime(s.lastPracticedAt)}</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</>
	);
}
export function MistakesView({ rows }: { rows: Mistake[] }) {
	if (!rows.length) return <p>{M.clean}</p>;
	return (
		<ul className="divide-y divide-border-default">
			{rows.map((m) => (
				<li className="space-y-2 py-4" key={m.id}>
					<p className="whitespace-pre-wrap break-words font-medium">{m.questionText}</p>
					<p className="text-sm">
						{[m.topicName, m.cognitiveLevel, m.isResolved ? M.resolved : M.unresolved]
							.filter(Boolean)
							.join(' · ')}
					</p>
					<p className="text-sm text-text-secondary">
						{M.wrong} {m.wrongCount} · {M.last} {formatDateTime(m.lastWrongAt)}
						{m.resolvedAt && ' · ' + M.resolved + ' ' + formatDateTime(m.resolvedAt)}
					</p>
				</li>
			))}
		</ul>
	);
}
