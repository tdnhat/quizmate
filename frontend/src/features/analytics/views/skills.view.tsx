import { Link } from 'react-router-dom';
import { subjectLabel } from '@/features/curriculum';
import { questionLabel } from '@/shared/question-labels';
import { DataTable } from '@/shared/ui/data-table';
import { APP_ROUTES } from '@/config/app-routes';
import { EmptyState } from '@/shared/ui/empty-state';
import { Progress } from '@/shared/ui/progress';
import { formatDateTime, formatPoints } from '@/lib/format';
import type { MistakeEntryResponse } from '../models/response/mistake-entry.response';
import type { SkillMapResponse, TopicMasteryResponse } from '../models/response/skill-map.response';
import { M } from '../configurations/messages.const';
export const tableStyle =
	'w-full text-left text-sm [&_th]:p-3 [&_td]:p-3 [&_tr]:border-b [&_tr]:border-border-default';
function MasteryBar({ score, label }: { score: number; label: string }) {
	return (
		<div className="min-w-0 max-w-96 lg:min-w-32 space-y-1">
			<span className="font-semibold tabular-nums">{formatPoints(score)}%</span>
			<Progress value={score} label={label} className="h-2" />
		</div>
	);
}
export function SkillsView({
	data,
	topic,
	subject,
}: {
	data: SkillMapResponse;
	topic?: number;
	subject?: number;
}) {
	const status = subject && data.hasPendingAnalytics ? <p role="status">{M.pending}</p> : null;
	const rows = data.items.filter((s) => !topic || s.topicId === topic);
	if (!subject && !rows.length) return <p className="text-text-secondary">{M.chooseSubject}</p>;
	if (!rows.length) {
		const browseUrl = subject
			? `${APP_ROUTES.quizzes}?subjectId=${subject}`
			: APP_ROUTES.quizzes;
		return (
			status ?? (
				<EmptyState
					variant="none-yet"
					title={data.hasAttempts ? M.noTopics : M.empty}
					description={M.startHint}
					action={{ label: M.browse, to: browseUrl }}
				/>
			)
		);
	}
	return (
		<>
			{status}
			{!topic && (
				<div className="space-y-1">
					<p>{M.overall}</p>
					<MasteryBar score={data.overallMastery} label={M.overall} />
				</div>
			)}
			<section aria-label={M.map}>
				<DataTable<TopicMasteryResponse>
					cardsBelow="lg"
					rows={rows}
					getRowId={(s) => s.topicId + '-' + s.cognitiveLevel}
					columns={[
						{
							key: 'topicName',
							header: M.topic,
							cardRole: 'title',
							cell: (s) => (
								<>
									{s.topicName}
									<div className="font-normal text-text-subtle">
										{subjectLabel(s.subjectName)}
									</div>
								</>
							),
						},
						{ key: 'cognitiveLevel', header: M.level, cell: (s) => questionLabel(s.cognitiveLevel) },
						{
							key: 'masteryScore',
							header: M.score,
							cell: (s) => {
								const same = (other: TopicMasteryResponse) =>
									other.topicId === s.topicId &&
									other.cognitiveLevel === s.cognitiveLevel;
								return (
									<>
										<MasteryBar
											score={s.masteryScore}
											label={s.topicName + ' ' + questionLabel(s.cognitiveLevel)}
										/>
										<div>
											{data.strengths.some(same)
												? M.strength
												: data.weaknesses.some(same)
													? M.weakness
													: null}
										</div>
									</>
								);
							},
						},
						{
							key: 'totalCorrect',
							header: M.correct,
							cell: (s) => (
								<>
									{s.totalCorrect} / {s.totalAttempted}
								</>
							),
						},
						{
							key: 'lastPracticedAt',
							header: M.date,
							cell: (s) => formatDateTime(s.lastPracticedAt),
						},
					]}
				/>
			</section>
		</>
	);
}
export function MistakesView({ rows, onClear }: { rows: MistakeEntryResponse[]; onClear?: () => void }) {
	if (!rows.length)
		return (
			<EmptyState
				variant={onClear ? 'no-results' : 'none-yet'}
				title={onClear ? M.clean : M.noMistakes}
				description={onClear ? undefined : M.mistakeHint}
				onClearFilters={onClear}
				layout="inline"
			/>
		);
	return (
		<ul className="divide-y divide-border-default">
			{rows.map((m) => (
				<li className="space-y-2 py-4" key={m.id}>
					{m.quizId ? (
						<Link
							to={APP_ROUTES.quizDetail(m.quizId)}
							className="block whitespace-pre-wrap break-words font-medium text-text-primary underline-offset-2 hover:text-brand hover:underline"
							aria-label={`${m.questionText} — ${M.viewQuiz}`}
						>
							{m.questionText}
						</Link>
					) : (
						<p className="whitespace-pre-wrap break-words font-medium">
							{m.questionText}
						</p>
					)}
					<p className="text-sm">
						{[m.topicName, questionLabel(m.cognitiveLevel), m.isResolved ? M.resolved : M.unresolved]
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
