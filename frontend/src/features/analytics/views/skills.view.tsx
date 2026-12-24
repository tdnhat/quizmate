import { Link } from 'react-router-dom';
import { subjectLabel } from '@/features/curriculum';
import { questionLabel } from '@/shared/question-labels';
import { Loader2 } from '@/shared/icons';
import { Button } from '@/shared/ui/button';
import { localize } from '@/lib/language';
import { APP_ROUTES } from '@/config/app-routes';
import { EmptyState } from '@/shared/ui/empty-state';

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
	const status = data.hasPendingAnalytics ? (
		<div
			role="status"
			className="flex items-center gap-3 rounded-container border border-brand-default/25 bg-brand-subtle p-4 text-sm font-medium text-brand-on-subtle"
		>
			<Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
			<span>{M.pending}</span>
		</div>
	) : null;
	const rows = data.items.filter((s) => !topic || s.topicId === topic);

	if (!rows.length) {
		const browseUrl = subject
			? `${APP_ROUTES.quizzes}?subjectId=${subject}`
			: APP_ROUTES.quizzes;
		return (
			status ?? (
				<EmptyState
					variant="none-yet"
					title={
						topic && data.items.length
							? localize('No practice for this topic yet', 'Chưa luyện chủ đề này')
							: data.hasAttempts
								? M.noTopics
								: M.empty
					}
					description={M.startHint}
					action={{ label: M.browse, to: browseUrl }}
				/>
			)
		);
	}

	const levels = [
		...new Set([
			'Remember',
			'Understand',
			'Apply',
			'Analyze',
			...rows.map((r) => r.cognitiveLevel),
		]),
	];
	const topics = new Map<number, Map<string, TopicMasteryResponse>>();
	for (const row of rows) {
		const group = topics.get(row.topicId) ?? new Map<string, TopicMasteryResponse>();
		group.set(row.cognitiveLevel, row);
		topics.set(row.topicId, group);
	}
	return (
		<div className="space-y-5">
			{status}
			{!topic && (
				<div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
					<div className="flex items-center gap-4 rounded-container border border-brand-border bg-brand-subtle/30 p-5">
						<div
							className="grid size-24 shrink-0 place-items-center rounded-full bg-surface-muted"
							style={{
								backgroundImage: `conic-gradient(var(--color-brand-strong) ${data.overallMastery}%, transparent 0)`,
							}}
						>
							<strong className="grid size-20 place-items-center rounded-full bg-surface type-h3 font-mono tabular-nums">
								{formatPoints(data.overallMastery)}%
							</strong>
						</div>
						<div>
							<strong>{M.overall}</strong>
							<p className="type-small text-text-secondary">
								{topics.size} {localize('topics practiced', 'chủ đề đã luyện')}
							</p>
						</div>
					</div>
					<div className="grid gap-3 lg:contents">
						{[data.strengths, data.weaknesses].map((group, i) => (
							<section key={i} className="rounded-container border bg-surface p-4">
								<h3
									className={
										i
											? 'font-semibold text-danger-foreground'
											: 'font-semibold text-success-foreground'
									}
								>
									{i ? M.weakness : M.strength}
								</h3>
								{group.slice(0, 3).map((r) => (
									<p
										key={r.topicId + r.cognitiveLevel}
										className="mt-2 flex justify-between gap-3 type-small"
									>
										<span className="wrap-anywhere">
											{r.topicName} · {questionLabel(r.cognitiveLevel)}
										</span>
										<strong className="shrink-0 font-mono tabular-nums">
											{formatPoints(r.masteryScore)}%
										</strong>
									</p>
								))}
								{!group.length && '—'}
							</section>
						))}
					</div>
				</div>
			)}
			<section className="md:overflow-hidden md:rounded-container md:border md:bg-surface">
				<div className="flex flex-wrap items-center justify-between gap-3 pb-3 md:p-5">
					<h2 className="type-h2 max-md:sr-only">
						{localize('Topics by cognitive level', 'Chủ đề × mức độ nhận thức')}
					</h2>
					<div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 type-caption text-text-secondary">
						<span className="inline-flex items-center gap-1.5">
							<span
								aria-hidden="true"
								className="size-3 rounded-xs border border-success/30 bg-success-subtle"
							/>
							<span className="font-mono tabular-nums">≥ 80%</span>
						</span>
						<span className="inline-flex items-center gap-1.5">
							<span
								aria-hidden="true"
								className="size-3 rounded-xs border border-attention-default/30 bg-warning-subtle"
							/>
							<span className="font-mono tabular-nums">50–79%</span>
						</span>
						<span className="inline-flex items-center gap-1.5">
							<span
								aria-hidden="true"
								className="size-3 rounded-xs border border-danger/30 bg-danger-subtle"
							/>
							<span className="font-mono tabular-nums">&lt; 50%</span>
						</span>
					</div>
				</div>
				<div className="md:overflow-auto">
					<table className="w-full text-left type-small max-md:block">
						<thead className="bg-surface-subtle type-caption text-text-secondary max-md:sr-only">
							<tr>
								<th className="p-3">{localize('Topic', 'Chủ đề')}</th>
								{levels.map((level) => (
									<th key={level} className="p-3 text-center">
										{questionLabel(level)}
									</th>
								))}
							</tr>
						</thead>
						<tbody className="max-md:grid max-md:gap-3">
							{Array.from(topics, ([id, group]) => (
								<tr
									key={id}
									className="border-t max-md:grid max-md:grid-cols-2 max-md:gap-2 max-md:rounded-container max-md:border max-md:bg-surface max-md:p-4"
								>
									<th className="col-span-2 wrap-anywhere md:p-4">
										{Array.from(group.values())[0]?.topicName}
									</th>
									{levels.map((level) => {
										const r = group.get(level);
										const info = r
											? [
													subjectLabel(r.subjectName),
													questionLabel(level),
													M.correct +
														' ' +
														r.totalCorrect +
														'/' +
														r.totalAttempted,
													formatDateTime(r.lastPracticedAt),
												].join(' · ')
											: undefined;
										return (
											<td key={level} className="text-center md:p-2">
												<span
													title={info}
													className={
														'inline-flex min-w-20 items-center justify-between rounded-control px-3 py-1.5 font-mono type-caption font-semibold tabular-nums max-md:w-full md:justify-center ' +
														(!r
															? 'bg-surface-subtle'
															: r.masteryScore >= 80
																? 'bg-success-subtle text-success-foreground'
																: r.masteryScore >= 50
																	? 'bg-warning-subtle text-warning-foreground'
																	: 'bg-danger-subtle text-danger-foreground')
													}
												>
													<span className="font-sans md:hidden">
														{questionLabel(level)}
													</span>
													<span className="sr-only">{info}</span>
													{r ? formatPoints(r.masteryScore) + '%' : '—'}
												</span>
											</td>
										);
									})}
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</section>
		</div>
	);
}
export function MistakesView({
	rows,
	onClear,
	onTutor,
}: {
	rows: MistakeEntryResponse[];
	onClear?: () => void;
	onTutor?: (id: number) => void;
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
					{m.canOpenQuiz && m.quizId ? (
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
						<span className="rounded-full bg-surface-subtle px-2 py-1 text-text-secondary">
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
					{m.reviewResultId ? (
						<Button asChild variant="outline" size="sm">
							<Link to={APP_ROUTES.quizResults(m.quizId, m.reviewResultId)}>
								{localize('Review assignment result', 'Xem lại kết quả bài tập')}
							</Link>
						</Button>
					) : (
						!m.canOpenQuiz && (
							<p className="text-sm text-text-secondary">
								{localize(
									'This question is unavailable for individual practice.',
									'Câu hỏi này hiện không thể luyện tập riêng.',
								)}
							</p>
						)
					)}
					{m.canOpenQuiz && !!m.quizId && (
						<div className="flex flex-wrap justify-end gap-2 pt-1">
							{onTutor && m.practiceQuestion && (
								<Button size="sm" onClick={() => onTutor(m.id)}>
									{localize('Ask AI Tutor', 'Hỏi gia sư AI')}
								</Button>
							)}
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
