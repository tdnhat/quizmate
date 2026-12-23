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
		[M.study, formatDuration(seconds)],
		[M.quizzes, quizzes],
		[M.assignments, assignments],
		[M.average, quizzes ? formatPoints(rate) + '%' : '—'],
	] as const;
	return (
		<dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
			{metrics.map(([label, value]) => (
				<div key={label} className="rounded-control bg-surface-subtle p-3">
					<dt className="type-caption text-text-secondary">{label}</dt>
					<dd className="type-h3 text-brand-strong">{value}</dd>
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
				{d.studentDisplayName} · {formatDate(d.weekStartUtc)} – {formatDate(d.weekEndUtc)} ·{' '}
				{d.isRead ? M.read : M.new}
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
						{topics
							.map((t) => t.topicName + ' (' + formatPoints(t.masteryScore) + '%)')
							.join(', ')}
					</p>
				)
			)}
		</div>
	);
}
