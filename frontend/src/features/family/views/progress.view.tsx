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
		<dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
			{metrics.map(([label, value]) => (
				<div key={label}>
					<dt className="text-sm text-text-secondary">{label}</dt>
					<dd className="text-lg font-semibold">{value}</dd>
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
			<SkillsView data={data.skillMap} />
		</div>
	);
}
export function DigestView({ entry: d }: { entry: WeeklyDigestResponse }) {
	const topics = readTopics(d.summaryJson);
	return (
		<div className="space-y-3">
			<h4 className="font-semibold">
				{d.studentDisplayName} · {formatDate(d.weekStartUtc)} – {formatDate(d.weekEndUtc)} ·{' '}
				{d.isRead ? M.read : M.new}
			</h4>
			<Metrics
				seconds={d.totalStudySeconds}
				quizzes={d.quizzesCompleted}
				assignments={d.assignmentsCompleted}
				rate={d.averagePassRate}
			/>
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
