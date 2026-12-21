import { Link } from 'react-router-dom';
import { subjectLabel } from '@/features/curriculum';
import { questionLabel } from '@/shared/question-labels';
import { Button } from '@/shared/ui/button';
import { localize } from '@/lib/language';
import { APP_ROUTES } from '@/config/app-routes';
import { EmptyState } from '@/shared/ui/empty-state';
import { Progress } from '@/shared/ui/progress';
import { formatDateTime, formatPoints } from '@/lib/format';
import type { MistakeEntryResponse } from '../models/response/mistake-entry.response';
import type { SkillMapResponse, TopicMasteryResponse } from '../models/response/skill-map.response';
import { M } from '../configurations/messages.const';
export const tableStyle =
	'w-full text-left text-sm [&_th]:p-3 [&_td]:p-3 [&_tr]:border-b [&_tr]:border-border-default';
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
		<div className="space-y-5 rounded-container border bg-surface p-5">
			{status}
			{!topic && (
				<p className="flex justify-between text-sm text-text-subtle">
					{M.overall}
					<span>{formatPoints(data.overallMastery)}%</span>
				</p>
			)}
			{rows.map((s) => {
				const same = (other: TopicMasteryResponse) =>
					other.topicId === s.topicId && other.cognitiveLevel === s.cognitiveLevel;
				const strong = data.strengths.some(same);
				const weak = data.weaknesses.some(same);
				return (
					<div key={s.topicId + '-' + s.cognitiveLevel} className="space-y-2">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h3 className="font-medium wrap-anywhere">{s.topicName}</h3>
							<span
								className={
									strong
										? 'text-success'
										: weak
											? 'text-warning'
											: 'text-text-muted'
								}
							>
								{strong ? M.strength : weak ? M.weakness : ''}{' '}
								{formatPoints(s.masteryScore)}%
							</span>
						</div>
						<Progress
							className="h-2"
							value={s.masteryScore}
							label={s.topicName + ' ' + questionLabel(s.cognitiveLevel)}
							variant={strong ? 'success' : weak ? 'warning' : 'neutral'}
						/>
						<p className="text-xs text-text-muted">
							{subjectLabel(s.subjectName)} · {questionLabel(s.cognitiveLevel)} ·{' '}
							{M.correct} {s.totalCorrect}/{s.totalAttempted} ·{' '}
							{formatDateTime(s.lastPracticedAt)}
						</p>
					</div>
				);
			})}
		</div>
	);
}
export function MistakesView({
	rows,
	onClear,
}: {
	rows: MistakeEntryResponse[];
	onClear?: () => void;
}) {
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
		<ul className="space-y-3">
			{rows.map((m) => (
				<li className="space-y-2 rounded-container border bg-surface p-4" key={m.id}>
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
					<div className="flex flex-wrap items-center gap-2 text-xs">
						<span className="rounded-full bg-success-subtle px-2 py-1 text-success">
							{questionLabel(m.cognitiveLevel)}
						</span>
						<span className={m.isResolved ? 'text-success' : 'text-warning'}>
							{m.isResolved ? M.resolved : M.unresolved}
						</span>
						<span className="text-text-muted">{m.topicName}</span>
					</div>
					<p className="text-xs text-text-secondary">
						{M.wrong} {m.wrongCount} · {M.last} {formatDateTime(m.lastWrongAt)}
						{m.resolvedAt && ' · ' + M.resolved + ' ' + formatDateTime(m.resolvedAt)}
					</p>
					{!!m.quizId && (
						<div className="flex flex-wrap justify-end gap-2 pt-1">
							<Button asChild variant="outline" size="sm">
								<Link to={APP_ROUTES.quizTake(m.quizId)}>
									{localize('Practice again', 'Luyện tập lại')}
								</Link>
							</Button>
							<Button asChild variant="outline" size="sm">
								<Link to={APP_ROUTES.quizDetail(m.quizId)}>{M.viewQuiz}</Link>
							</Button>
						</div>
					)}
				</li>
			))}
		</ul>
	);
}
