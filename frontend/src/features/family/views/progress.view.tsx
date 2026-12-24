import { SkillsView } from '@/features/analytics';
import { formatDate, formatDuration, formatPoints } from '@/lib/format';
import { M } from '../configurations/messages.const';
import { readTopics } from '../configurations/family.schema';
import type { ChildDashboardResponse } from '../models/response/child-dashboard.response';
import type { WeeklyDigestResponse } from '../models/response/weekly-digest.response';

function Metrics({
	seconds,
	quizzes,
	assignments,
	rate,
}: {
	seconds: number;
	quizzes: number;
	assignments: number;
	rate: number;
}) {
	const metrics = [
		[M.study, formatDuration(seconds), 'text-text-default'],
		[M.quizzes, quizzes, 'text-brand-strong'],
		[M.assignments, assignments, 'text-brand-strong'],
		[M.average, quizzes ? formatPoints(rate) + '%' : '—', 'text-brand-strong'],
	] as const;
	return (
		<dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
			{metrics.map(([label, value, color]) => (
				<div key={label} className="rounded-control bg-surface-subtle p-3">
					<dt className="type-caption text-text-secondary">{label}</dt>
					<dd className={'type-h3 ' + color}>{value}</dd>
				</div>
			))}
		</dl>
	);
}
export function ProgressView({ data }: { data: ChildDashboardResponse }) {
	return (
		<div className="space-y-4">
			<h3 className="font-semibold">
				{data.displayName} · {M.week}
			</h3>
			<Metrics
				seconds={data.studySecondsLast7Days}
				quizzes={data.quizzesCompletedLast7Days}
				assignments={data.assignmentsCompletedLast7Days}
				rate={data.averagePassRateLast7Days}
			/>
			<p>
				{M.pending} {data.pendingAssignmentsCount}
			</p>
			{data.skillMap.hasPendingAnalytics && <p role="status">{M.processing}</p>}
			<details>
				<summary className="cursor-pointer font-semibold text-brand-strong">
					{M.dashboard} · {data.displayName}
				</summary>
				<SkillsView data={data.skillMap} />
			</details>
		</div>
	);
}
export function DigestView({
	entry: d,
	compact,
}: {
	entry: WeeklyDigestResponse;
	compact?: boolean;
}) {
	const topics = readTopics(d.summaryJson);
	return (
		<div className="space-y-2 min-w-0 flex-1 basis-72 type-small">
			<h4 className="font-semibold">
				{d.studentDisplayName} · {formatDate(d.weekStartUtc)} – {formatDate(d.weekEndUtc)}
			</h4>
			{compact ? (
				<p className="text-text-secondary">
					{M.study} · {formatDuration(d.totalStudySeconds)} · {M.quizzes} ·{' '}
					{d.quizzesCompleted} ·{' '}
					{d.quizzesCompleted ? formatPoints(d.averagePassRate) + '%' : '—'}
				</p>
			) : (
				<Metrics
					seconds={d.totalStudySeconds}
					quizzes={d.quizzesCompleted}
					assignments={d.assignmentsCompleted}
					rate={d.averagePassRate}
				/>
			)}
			{topics === null ? (
				<p>{M.summaryError}</p>
			) : (
				topics.length > 0 && (
					<p>
						{M.weak} ·{' '}
						{topics.map((t, index) => (
							<span key={t.topicId}>
								{index > 0 && ', '}
								{t.topicName} (
								<span className="font-mono tabular-nums">
									{formatPoints(t.masteryScore)}%
								</span>
								)
							</span>
						))}
					</p>
				)
			)}
		</div>
	);
}
