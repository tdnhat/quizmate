import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip';
import { EmptyState } from '@/shared/ui/empty-state';
import { formatPoints } from '@/lib/format';
import { localize } from '@/lib/language';
import { Button } from '@/shared/ui/button';
import type {
	ClassHeatmapResponse,
	HeatmapTopicResponse,
} from '../models/response/class-heatmap.response';
import { M } from '../configurations/messages.const';
import { tableStyle } from './skills.view';

function tone(score: number) {
	return score >= 80
		? 'bg-success-subtle text-success-foreground'
		: score >= 50
			? 'bg-warning-subtle text-warning-foreground'
			: 'bg-danger-subtle text-danger-foreground';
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
			{assign && (
				<details className="relative w-fit ml-auto">
					<summary className="cursor-pointer rounded-control bg-brand-strong px-4 py-2 text-sm font-semibold text-white">
						<span className="sm:hidden">{localize('Practice', 'Bổ trợ')}</span>
						<span className="max-sm:hidden">
							{localize('Assign extra practice', 'Giao bài luyện tập bổ trợ')}
						</span>
					</summary>
					<div className="absolute right-0 z-20 grid w-64 gap-2 rounded-container border bg-surface p-3 shadow-overlay">
						{data.topics.map((topic) => (
							<Button
								key={topic.topicId}
								variant="outline"
								className="h-auto whitespace-normal"
								aria-label={M.remedial + ' · ' + topic.topicName}
								onClick={(e) => {
									e.currentTarget.closest('details')?.removeAttribute('open');
									assign(topic);
								}}
							>
								{topic.topicName}
							</Button>
						))}
					</div>
				</details>
			)}
			{!!data.weakestTopics.length && (
				<p className="max-sm:hidden rounded-control bg-brand-subtle p-4 text-sm text-brand-on-subtle wrap-anywhere">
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
				className="max-h-[65dvh] max-w-full overflow-auto scroll-pl-36 rounded-container border border-border-control bg-surface max-sm:max-h-none max-sm:overflow-visible max-sm:border-0 max-sm:bg-transparent"
			>
				<table
					className={
						tableStyle +
						' max-sm:block max-sm:[&_th]:min-w-0 max-sm:[&_td]:p-0 max-sm:[&_td]:min-w-0 max-sm:[&_td]:wrap-anywhere max-sm:[&_th]:p-0 max-sm:[&_th]:wrap-anywhere'
					}
				>
					<caption className="sr-only">{M.legend}</caption>
					<thead className="sm:sticky top-0 z-10 bg-surface-subtle max-sm:hidden">
						<tr>
							<th scope="col" className="sticky left-0 z-10 bg-surface max-sm:hidden">
								{M.student}
							</th>
							{data.topics.map((t) => (
								<th key={t.topicId} scope="col" className="sm:min-w-44">
									<div className="space-y-2">
										<p className="max-sm:text-xs">{t.topicName}</p>
										<p
											className={
												tone(t.averageMastery) +
												' max-sm:hidden rounded-control px-2 py-1 font-mono font-semibold tabular-nums'
											}
										>
											{M.average} {formatPoints(t.averageMastery)}%
										</p>
									</div>
								</th>
							))}
						</tr>
					</thead>
					<tbody className="max-sm:block">
						{data.students.map((s) => {
							const cells = new Map(s.cells.map((c) => [c.topicId, c]));
							return (
								<tr
									key={s.studentId}
									className="max-sm:mb-3 max-sm:grid max-sm:grid-cols-2 max-sm:gap-2 max-sm:rounded-container max-sm:border max-sm:border-border-control max-sm:bg-surface-default max-sm:p-4 max-sm:last:mb-0"
								>
									<th
										className="sticky left-0 sm:min-w-24 sm:max-w-32 max-sm:static max-sm:col-span-full max-sm:pb-1 max-sm:text-sm max-sm:font-semibold wrap-anywhere bg-surface max-sm:bg-transparent"
										scope="row"
									>
										{s.displayName || s.userName}
									</th>
									{data.topics.map((t) => {
										const cell = cells.get(t.topicId);
										return !cell || cell.masteryScore === null ? (
											<td
												key={t.topicId}
												className="mastery-missing text-text-secondary max-sm:flex max-sm:min-h-11 max-sm:flex-col max-sm:justify-between max-sm:gap-1 max-sm:rounded-control max-sm:!p-2.5 max-sm:text-left"
											>
												<span className="block type-caption wrap-anywhere sm:hidden">
													{t.topicName}
												</span>
												<span className="max-sm:text-xs">{M.noData}</span>
											</td>
										) : (
											<td key={t.topicId} className="text-center">
												<Tooltip toggleable delay={250}>
													<TooltipTrigger>
														<button
															type="button"
															className={
																tone(cell.masteryScore) +
																' min-h-11 cursor-pointer rounded-control px-3 py-1 font-mono tabular-nums hover:underline focus-visible:outline-2 focus-visible:outline-current max-sm:flex max-sm:h-full max-sm:w-full max-sm:flex-col max-sm:items-start max-sm:justify-between max-sm:gap-1 max-sm:p-2.5 max-sm:text-left max-sm:text-xs'
															}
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
															<span className="block font-sans type-caption font-normal wrap-anywhere sm:hidden">
																{t.topicName}
															</span>
															<strong className="font-mono tabular-nums">
																{formatPoints(cell.masteryScore)}%
															</strong>
															<span className="sr-only">
																{M.attempts} {cell.totalAttempted}
															</span>
														</button>
													</TooltipTrigger>
													<TooltipContent className="max-w-64 wrap-anywhere">
														{s.displayName || s.userName} ·{' '}
														{t.topicName}
														<span className="sr-only">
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
