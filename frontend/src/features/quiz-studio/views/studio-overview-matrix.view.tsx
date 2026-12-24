import { Button } from '@/shared/ui/button';
import { buildMatrix } from '../utils/matrix-export.utility';
import { Shuffle, Scale } from '@/shared/icons';
import { Popover, PopoverTrigger, PopoverContent } from '@/shared/ui/popover';
import { useMemo, useState } from 'react';
import type { FieldArrayWithId } from 'react-hook-form';
import type { TopicResponse } from '@/features/curriculum';
import { localize } from '@/lib/language';
import { Copy, Pencil, Plus, Trash2 } from '@/shared/icons';
import { RowActions } from '@/shared/ui/row-actions';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';
import {
	COGNITIVE_LEVEL_VALUES,
	type QuizStudioFormValues,
	type StudioQuestionValues,
} from '../configurations/quiz-studio.schema';

type CognitiveLevel = (typeof COGNITIVE_LEVEL_VALUES)[number];
type StudioQuestionType = StudioQuestionValues['questionType'];

interface Props {
	fields: FieldArrayWithId<QuizStudioFormValues, 'questions'>[];
	questions: StudioQuestionValues[];
	topics: TopicResponse[];
	active: number;
	timeMinutes: number | null;
	passingScore: number;
	difficultyLabel?: string;
	estimates?: QuizStudioFormValues['examSettings'];
	issueCounts: Map<number, number>;
	disabled: boolean;
	canRemove: boolean;
	onSelect: (index: number) => void;
	onCheck: () => void;
	onOrder: (items: StudioQuestionValues[]) => void;
	onAdd: (sectionName?: string) => void;
	onDuplicate: (index: number) => void;
	onRemove: (index: number) => void;
	onGoEditor: () => void;
	onGoSettings: () => void;
}

export function StudioOverviewMatrixView({
	fields,
	questions,
	topics,
	active,
	timeMinutes,
	passingScore,
	difficultyLabel,
	estimates,
	issueCounts,
	disabled,
	canRemove,
	onSelect,
	onCheck,
	onOrder,
	onAdd,
	onDuplicate,
	onRemove,
	onGoEditor,
	onGoSettings,
}: Props) {
	const { matrixRows, levelTotals, levelLabels, totalPoints } = useMemo(
		() => buildMatrix(questions, topics),
		[questions, topics],
	);
	const avgPoints = questions.length ? Math.round((totalPoints / questions.length) * 10) / 10 : 0;

	const sections = useMemo(() => {
		const groups = new Map<
			string,
			{ key: string; label: string; firstIndex: number; count: number; points: number }
		>();
		questions.forEach((question, index) => {
			const label =
				question.sectionName?.trim() ||
				matrixRows.find((row) => row.key === (question.topicId ?? 'none'))?.label ||
				'';
			const section = groups.get(label) ?? {
				key: label,
				label,
				firstIndex: index,
				count: 0,
				points: 0,
			};
			section.count++;
			section.points += Number(question.points) || 0;
			groups.set(label, section);
		});
		return [...groups.values()];
	}, [questions, matrixRows]);
	const reorder = (balance: boolean) => {
		const ordered = [...questions];
		if (balance) {
			const groups = new Map<CognitiveLevel, StudioQuestionValues[]>();
			for (const q of questions) {
				const bucket = groups.get(q.cognitiveLevel) ?? [];
				bucket.push(q);
				groups.set(q.cognitiveLevel, bucket);
			}
			ordered.length = 0;
			while (ordered.length < questions.length) {
				for (const bucket of groups.values()) {
					const next = bucket.shift();
					if (next) ordered.push(next);
				}
			}
		} else {
			for (let i = ordered.length - 1; i > 0; i--) {
				const j = Math.floor(Math.random() * (i + 1));
				[ordered[i], ordered[j]] = [ordered[j], ordered[i]];
			}
		}
		onOrder(ordered);
	};
	const shuffle = (
		<Button
			variant="outline"
			type="button"
			disabled={disabled || questions.length < 2}
			onClick={() => reorder(false)}
		>
			<Shuffle aria-hidden="true" />
			{localize('Shuffle questions', 'Xáo trộn thứ tự đề')}
		</Button>
	);
	const typeDistribution = useMemo(() => {
		const counts = new Map<StudioQuestionType | 'Code' | 'Choice', number>();
		for (const q of questions) {
			const type =
				q.questionType === 'FillInTheBlank' && q.codeInput
					? 'Code'
					: q.questionType === 'SingleChoice' || q.questionType === 'MultipleChoice'
						? 'Choice'
						: q.questionType;
			counts.set(type, (counts.get(type) ?? 0) + 1);
		}
		return Array.from(counts.entries())
			.map(([type, count]) => ({
				type,
				label:
					type === 'Code'
						? 'Code'
						: type === 'Choice'
							? localize('Multiple choice', 'Trắc nghiệm lựa chọn')
							: type === 'TrueFalse'
								? localize('True / False', 'Trắc nghiệm Đúng / Sai')
								: type === 'FillInTheBlank'
									? localize('Short answer', 'Trả lời ngắn')
									: M.questionTypeLabels[type],
				count,
				pct: questions.length ? Math.round((count / questions.length) * 100) : 0,
			}))
			.sort((a, b) => b.count - a.count);
	}, [questions]);

	const passPoints = Math.round(((totalPoints * passingScore) / 100) * 10) / 10;

	return (
		<div className="studio-layout studio-matrix">
			{/* Left Column — Structure */}
			<aside className="hidden min-h-0 flex-col border-r border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] lg:flex">
				<div className="flex h-[54px] shrink-0 items-center border-b border-[var(--studio-border)] px-[22px]">
					<h2 className="text-[13px] font-semibold uppercase text-[var(--studio-ink)]">
						{localize('Quiz structure', 'Cấu trúc đề')}
					</h2>
				</div>
				<div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-[22px]">
					<div className="rounded-[var(--studio-radius-md)] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] px-3 py-2.5 text-[13px] tabular-nums text-[var(--studio-ink)]">
						{questions.length} {localize('questions', 'câu hỏi')} · {totalPoints}{' '}
						{localize('points', 'điểm')}
						{timeMinutes ? ` · ${timeMinutes} ${localize('min', 'phút')}` : ''}
					</div>

					<ul className="divide-y divide-[var(--studio-border)]">
						{sections.map((row, idx) => (
							<li key={String(row.key)}>
								<button
									type="button"
									disabled={disabled}
									onClick={() => onSelect(row.firstIndex)}
									className="flex w-full flex-col gap-1 py-3 pl-4 [&>span:first-child]:-ml-4 text-left transition-colors hover:border-[var(--studio-accent-bright)] hover:bg-[var(--studio-hover)] disabled:opacity-50"
								>
									<span className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--studio-ink-muted)]">
										<span
											aria-hidden="true"
											data-qtype={questions[row.firstIndex]?.questionType}
											className="studio-type-dot shrink-0"
										/>
										{localize(`Group ${idx + 1}`, `Phần ${idx + 1}`)}
									</span>
									<span className="truncate text-[13px] font-semibold text-[var(--studio-ink)]">
										{row.label}
									</span>
									<span className="text-[11px] tabular-nums text-[var(--studio-ink-subtle)]">
										{row.count} {localize('qs', 'câu')} · {row.points}đ
									</span>
								</button>
							</li>
						))}
					</ul>

					<div className="space-y-2.5 rounded-[var(--studio-radius-md)] border border-[var(--studio-border)] bg-[var(--studio-surface)] p-3">
						<h3 className="sr-only">
							{localize('Cognitive levels', 'Mức độ nhận thức')}
						</h3>
						<div className="flex items-center gap-3">
							<CognitiveDonut total={questions.length} totals={levelTotals} />
							<ul className="min-w-0 flex-1 space-y-1.5 text-[11px]">
								{COGNITIVE_LEVEL_VALUES.map((level) => {
									const count = levelTotals[level].count;
									if (!count) return null;
									const pct = questions.length
										? Math.round((count / questions.length) * 100)
										: 0;
									return (
										<li
											key={level}
											className="flex items-center justify-between gap-1.5"
										>
											<span className="inline-flex min-w-0 items-center gap-1.5 text-[var(--studio-ink-muted)]">
												<span
													aria-hidden="true"
													data-level={level}
													className="studio-cog-dot size-2 shrink-0 rounded-full"
												/>
												<span className="truncate">
													{levelLabels[level]}
												</span>
											</span>
											<span className="shrink-0 tabular-nums text-[var(--studio-ink)]">
												{pct}% ({count})
											</span>
										</li>
									);
								})}
							</ul>
						</div>
					</div>
				</div>

				<div className="shrink-0 border-t border-[var(--studio-border)] px-3 py-2">
					<SectionCreator onAdd={onAdd} disabled={disabled} />
				</div>
			</aside>

			{/* Center Column — Matrix & Cards */}
			<div className="flex min-h-0 min-w-0 flex-col bg-[var(--studio-bg-deep)]">
				<div className="flex h-[54px] shrink-0 items-center justify-between border-b border-[var(--studio-border)] px-4 md:px-6">
					<h2 className="text-[13px] font-semibold uppercase text-[var(--studio-ink)]">
						{localize('Overview & distribution matrix', 'Tổng quan & ma trận đề thi')}
					</h2>
					<button
						type="button"
						disabled={disabled}
						onClick={() => onAdd()}
						className="studio-btn min-h-8 gap-1.5 rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[13px] shadow-none "
					>
						<Plus className="size-3.5" aria-hidden="true" />
						{M.addQuestionButton}
					</button>
				</div>
				<div className="studio-matrix-body mx-auto w-full max-w-7xl min-h-0 flex-1 space-y-[18px] px-4 pt-[18px] pb-5 md:px-[22px] lg:overflow-y-auto">
					<div className="space-y-4">
						<h3 className="text-2xl font-bold text-[var(--studio-ink)]">
							{localize(
								'Question & cognitive distribution matrix',
								'Ma trận phân bổ câu hỏi & độ khó',
							)}
						</h3>

						<details className="text-sm text-[var(--studio-ink-muted)]">
							<summary className="cursor-pointer py-2">
								{localize('Read the matrix', 'Cách đọc ma trận')}
							</summary>
							<p>
								{localize(
									'Compare question counts and points by topic and cognitive level. Adjust questions in the editor to rebalance the quiz. Export data downloads this table as CSV.',
									'So sánh số câu và điểm theo chủ đề và mức độ nhận thức. Chỉnh câu hỏi trong trình soạn thảo để cân đối đề. Chọn Xuất dữ liệu để tải bảng CSV.',
								)}
							</p>
						</details>
						<div className="grid grid-cols-2 gap-[15px] sm:grid-cols-3 lg:grid-cols-5">
							<StatCard
								label={M.questionsSectionTitle}
								value={String(questions.length)}
							/>
							<StatCard
								label={localize('Pass mark', 'Điểm đạt')}
								value={String(passPoints)}
							/>
							<StatCard label={M.totalPoints} value={String(totalPoints)} />
							<StatCard
								label={localize('Minutes', 'Phút')}
								value={timeMinutes ? String(timeMinutes) : '—'}
							/>
							<StatCard
								label={localize('Avg / Q', '/ Câu')}
								value={`${avgPoints}đ`}
							/>
						</div>

						{/* Matrix Table */}
						<div className="overflow-x-auto rounded-[var(--studio-radius-lg)] border border-[var(--studio-border)] bg-[var(--studio-surface)]">
							<table className="w-full min-w-[34rem] border-collapse text-left text-[13px]">
								<thead>
									<tr className="border-b border-[var(--studio-border)] bg-[var(--studio-bg-deep)] text-[var(--studio-ink-muted)]">
										<th className="px-3.5 py-2.5 font-medium">
											{localize('Topic', 'Chủ đề / Kiến thức')}
										</th>
										{COGNITIVE_LEVEL_VALUES.map((level) => (
											<th
												key={level}
												className="px-3 py-2.5 text-center font-medium"
											>
												{levelLabels[level]}
											</th>
										))}
										<th className="px-3.5 py-2.5 text-right font-medium">
											{localize('Total', 'Tổng câu / Điểm')}
										</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-[var(--studio-border)]">
									{matrixRows.map((row) => (
										<tr
											key={String(row.key)}
											className="hover:bg-[var(--studio-hover)]/60"
										>
											<td className="px-3.5 py-2.5 font-medium text-[var(--studio-ink)]">
												{row.label}
											</td>
											{COGNITIVE_LEVEL_VALUES.map((level) => {
												const cell = row.byLevel[level];
												return (
													<td
														key={level}
														className="px-3 py-2.5 text-center tabular-nums text-[var(--studio-ink-muted)]"
													>
														{cell.count > 0 ? (
															<span className="text-[var(--studio-ink)]">
																{cell.count} {localize('qs', 'câu')}{' '}
																<span className="text-[var(--studio-ink-subtle)]">
																	({cell.points}đ)
																</span>
															</span>
														) : (
															<span className="text-[var(--studio-ink-subtle)]">
																0
															</span>
														)}
													</td>
												);
											})}
											<td className="px-3.5 py-2.5 text-right font-semibold tabular-nums text-[var(--studio-ink)]">
												{row.count} {localize('qs', 'câu')} / {row.points}đ
											</td>
										</tr>
									))}
								</tbody>
								<tfoot>
									<tr className="border-t border-[var(--studio-border-strong)] bg-[var(--studio-bg-deep)] font-semibold tabular-nums text-[var(--studio-ink)]">
										<td className="px-3.5 py-2.5 font-sans">
											{localize('Total', 'Tổng cộng')}
										</td>
										{COGNITIVE_LEVEL_VALUES.map((level) => (
											<td key={level} className="px-3 py-2.5 text-center">
												{levelTotals[level].count} {localize('qs', 'câu')}{' '}
												<span className="font-normal text-[var(--studio-ink-muted)]">
													({levelTotals[level].points}đ)
												</span>
											</td>
										))}
										<td className="px-3.5 py-2.5 text-right text-[var(--studio-ink)]">
											{questions.length} {localize('qs', 'câu')} /{' '}
											{totalPoints}đ
										</td>
									</tr>
								</tfoot>
							</table>
						</div>

						{/* Question-type distribution bars */}
						<div className="space-y-3 rounded-[var(--studio-radius-lg)] border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4">
							<h3 className="text-[15px] font-semibold text-[var(--studio-ink)]">
								{localize(
									'Distribution by question type',
									'Phân bổ theo dạng câu hỏi',
								)}
							</h3>
							<ul className="space-y-2">
								{typeDistribution.map((entry) => (
									<li
										key={entry.type}
										className="grid grid-cols-[minmax(0,25%)_auto_minmax(0,1fr)_auto] items-center gap-3 text-[13px]"
									>
										<span className="inline-flex min-w-0 items-center gap-2 text-[var(--studio-ink)]">
											<span
												aria-hidden="true"
												data-qtype={entry.type}
												className="studio-type-dot shrink-0"
											/>
											<span className="truncate">{entry.label}</span>
										</span>
										<span className="tabular-nums text-[var(--studio-ink-muted)]">
											{entry.count} {localize('qs', 'câu')}
										</span>
										<div className="h-2.5 overflow-hidden rounded-full bg-[var(--studio-hover)]">
											<div
												data-qtype={entry.type}
												className="studio-type-bar h-full rounded-full transition-[width] duration-200"
												style={{ width: `${entry.pct}%` }}
											/>
										</div>
										<span className="text-right tabular-nums text-[var(--studio-ink-muted)]">
											{entry.pct}%
										</span>
									</li>
								))}
							</ul>
						</div>
					</div>

					<div className="flex flex-wrap gap-3">
						{shuffle}
						<Button
							variant="outline"
							type="button"
							disabled={disabled || questions.length < 2}
							onClick={() => reorder(true)}
							title={localize(
								'Alternate cognitive levels',
								'Xen kẽ mức độ nhận thức',
							)}
						>
							<Scale aria-hidden="true" />
							{localize('Balance distribution', 'Tối ưu hóa phân phối')}
						</Button>
						<Button
							variant="outline"
							className="xl:hidden"
							type="button"
							onClick={onGoEditor}
						>
							{M.studioEditor}
						</Button>
						<Button
							variant="outline"
							className="xl:hidden"
							type="button"
							onClick={onGoSettings}
						>
							{M.settings}
						</Button>
					</div>

					{/* Question cards grid for quick jump / duplicate / delete */}
					<section
						id="studio-question-list"
						tabIndex={-1}
						className="space-y-3 border-t border-[var(--studio-border)] pt-5"
					>
						<h3 className="text-[13px] font-semibold text-[var(--studio-ink-muted)]">
							{localize('All questions', 'Danh sách câu hỏi')}
						</h3>
						<ol className="grid gap-3 sm:grid-cols-2">
							{fields.map((field, index) => {
								const question = questions[index] ?? field;
								const issues = issueCounts.get(index);
								return (
									<li key={field.id} className="group relative min-w-0">
										<button
											type="button"
											disabled={disabled}
											onClick={() => onSelect(index)}
											aria-current={index === active ? 'step' : undefined}
											className="flex h-full min-h-32 w-full flex-col gap-3 rounded-[var(--studio-radius-lg)] border border-[var(--studio-border)] bg-[var(--studio-surface)] p-4 text-left transition-colors group-hover:border-[var(--studio-accent-bright)] aria-[current=step]:border-[var(--studio-accent)] aria-[current=step]:bg-[var(--studio-accent-soft)] focus-visible:outline-2 focus-visible:outline-[var(--studio-accent-bright)]"
										>
											<span className="flex w-full items-center gap-2 pr-12 text-[13px] text-[var(--studio-ink-muted)] lg:pr-24">
												<span
													aria-hidden="true"
													data-qtype={question.questionType}
													className="studio-type-dot shrink-0"
												/>
												<span className="font-semibold tabular-nums text-[var(--studio-accent-bright)]">
													Q-{index + 1}
												</span>
												<span className="truncate">
													{M.questionTypeLabels[question.questionType]}
												</span>
											</span>
											<span className="block w-full min-w-0 truncate text-sm font-semibold text-[var(--studio-ink)]">
												{question.text.trim() || M.untitled}
											</span>
											<span className="mt-auto flex w-full flex-wrap justify-between gap-2 text-[11px] tabular-nums text-[var(--studio-ink-muted)]">
												<span>
													{M.fields.points}: {question.points}
												</span>
												{question.timeLimitSeconds != null && (
													<span>
														{M.cardSeconds(question.timeLimitSeconds)}
													</span>
												)}
												{issues && (
													<span className="font-sans font-medium text-[var(--studio-error)]">
														{M.issues(issues)}
													</span>
												)}
											</span>
										</button>
										<div className="absolute top-2.5 right-2 flex items-center gap-1 transition-opacity lg:pointer-fine:opacity-0 lg:pointer-fine:group-hover:opacity-100 lg:pointer-fine:group-focus-within:opacity-100 lg:pointer-fine:has-[[aria-expanded=true]]:opacity-100">
											<div className="hidden lg:block">
												<button
													type="button"
													aria-label={M.editCard(index + 1)}
													disabled={disabled}
													onClick={() => onSelect(index)}
													className="studio-icon size-11 md:size-11 lg:pointer-fine:size-8"
												>
													<Pencil aria-hidden="true" />
												</button>
											</div>
											<RowActions
												ariaLabel={M.cardActions(index + 1)}
												disabled={disabled}
												className="size-11 md:size-11 lg:pointer-fine:size-8"
												items={[
													{
														key: 'duplicate',
														label: M.duplicateQuestion,
														icon: Copy,
														onSelect: () => onDuplicate(index),
													},
													{
														key: 'remove',
														label: M.removeQuestionButton,
														icon: Trash2,
														tone: 'danger',
														disabled: !canRemove,
														onSelect: () => onRemove(index),
													},
												]}
											/>
										</div>
									</li>
								);
							})}
						</ol>
					</section>
				</div>
			</div>

			{/* Right Column — Exam Specs */}
			<aside className="hidden min-h-0 flex-col border-l border-[var(--studio-border)] bg-[var(--studio-surface-subtle)] xl:flex">
				<div className="flex h-[54px] shrink-0 items-center border-b border-[var(--studio-border)] px-[22px]">
					<h2 className="text-[13px] font-semibold uppercase text-[var(--studio-ink)]">
						{localize('Quiz metrics', 'Chỉ số đề thi')}
					</h2>
				</div>
				<div className="min-h-0 flex-1 overflow-y-auto p-[22px]">
					<div className="space-y-2">
						<h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--studio-ink-subtle)]">
							{localize('Parameters', 'Thông số đề thi')}
						</h3>
						<dl className="space-y-[13.5px] text-[13px]">
							<div>
								<dt className="text-[var(--studio-ink-muted)]">
									{localize('Time limit', 'Thời gian làm bài')}
								</dt>
								<dd className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--studio-ink)]">
									{timeMinutes
										? `${timeMinutes} ${localize('minutes', 'phút')}`
										: localize('Untimed', 'Không giới hạn')}
								</dd>
							</div>
							<div>
								<dt className="text-[var(--studio-ink-muted)]">
									{localize('Total scale', 'Thang điểm')}
								</dt>
								<dd className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--studio-ink)]">
									{totalPoints} {localize('pts', 'điểm')}
								</dd>
							</div>
							<div>
								<dt className="text-[var(--studio-ink-muted)]">
									{localize('Passing score', 'Điểm đạt yêu cầu')}
								</dt>
								<dd className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--studio-ink)]">
									{passPoints} / {totalPoints} ({passingScore}%)
								</dd>
							</div>
							<div>
								<dt className="text-[var(--studio-ink-muted)]">
									{localize('Estimated difficulty', 'Ước tính độ khó')}
								</dt>
								<dd className="mt-0.5">
									{difficultyLabel}
									{estimates?.estimatedDifficulty != null &&
										' (' + estimates.estimatedDifficulty + ' / 10)'}
								</dd>
							</div>
							<div>
								<dt className="text-[var(--studio-ink-muted)]">
									{localize('Expected completion', 'Tỷ lệ hoàn thành dự kiến')}
								</dt>
								<dd className="mt-0.5">
									{estimates?.expectedCompletion != null
										? estimates.expectedCompletion + '%'
										: localize('Not set', 'Chưa đặt')}
								</dd>
							</div>
						</dl>
					</div>

					<div className="mt-[18px] space-y-[9px]">
						<Button
							variant="outline"
							className="w-full whitespace-normal h-auto min-h-11"
							type="button"
							onClick={onCheck}
						>
							{localize('Check structure', '✓ Xác nhận cấu trúc đề')}
						</Button>
						<Button
							variant="outline"
							className="w-full whitespace-normal h-auto min-h-11"
							disabled={disabled || questions.length < 2}
							type="button"
							onClick={() => reorder(false)}
						>
							{localize('Shuffle exam', 'Xáo trộn đề ngẫu nhiên')}
						</Button>
						<Button
							variant="outline"
							className="w-full whitespace-normal h-auto min-h-11"
							type="button"
							onClick={() => {
								const list = document.getElementById('studio-question-list');
								list?.focus({ preventScroll: true });
								list?.scrollIntoView({ block: 'start' });
							}}
						>
							{localize('Classification details', 'Xem chi tiết phân loại')}
						</Button>
					</div>
				</div>
			</aside>
		</div>
	);
}

const COG_STROKE: Record<CognitiveLevel, string> = {
	Remember: 'var(--studio-accent)',
	Understand: 'var(--studio-success)',
	Apply: 'var(--studio-type-order)',
	Analyze: 'var(--studio-warning)',
};

function CognitiveDonut({
	total,
	totals,
}: {
	total: number;
	totals: Record<CognitiveLevel, { count: number; points: number }>;
}) {
	let offset = 0;
	return (
		<svg viewBox="0 0 36 36" className="size-12 shrink-0 -rotate-90" aria-hidden="true">
			<circle
				cx="18"
				cy="18"
				r="14"
				fill="none"
				stroke="var(--studio-hover)"
				strokeWidth="4.5"
			/>
			{total > 0 &&
				COGNITIVE_LEVEL_VALUES.map((level) => {
					const pct = (totals[level].count / total) * 100;
					if (pct <= 0) return null;
					const dash = `${pct * 0.8796} 88`;
					const currentOffset = -offset * 0.8796;
					offset += pct;
					return (
						<circle
							key={level}
							cx="18"
							cy="18"
							r="14"
							fill="none"
							stroke={COG_STROKE[level]}
							strokeWidth="4.5"
							strokeDasharray={dash}
							strokeDashoffset={currentOffset}
						/>
					);
				})}
		</svg>
	);
}

function StatCard({ label, value }: { label: string; value: string }) {
	return (
		<div className="rounded-[var(--studio-radius-md)] border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3 py-[9.5px]">
			<p className="text-lg font-semibold tabular-nums text-[var(--studio-ink)]">{value}</p>
			<p className="mt-0.5 text-[13px] text-[var(--studio-ink-muted)]">{label}</p>
		</div>
	);
}

function SectionCreator({ onAdd, disabled }: { onAdd: (name: string) => void; disabled: boolean }) {
	const [open, setOpen] = useState(false);
	const [name, setName] = useState('');
	function add() {
		if (disabled || !name.trim()) return;
		setOpen(false);
		onAdd(name.trim());
	}
	return (
		<Popover
			open={open}
			onOpenChange={(next) => {
				if (next) setName('');
				setOpen(next);
			}}
		>
			<PopoverTrigger>
				<button
					type="button"
					className="studio-btn min-h-9 w-full justify-start gap-2 px-2.5"
					disabled={disabled}
				>
					<Plus />
					{localize('Add section', 'Thêm phần mới')}
				</button>
			</PopoverTrigger>
			<PopoverContent className="studio-workbench-overlay studio-section-create">
				<label>
					{localize('Section name', 'Tên phần')}
					<input
						autoFocus
						maxLength={160}
						value={name}
						onChange={(e) => setName(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
								e.preventDefault();
								add();
							}
						}}
					/>
				</label>
				<footer>
					<button type="button" onClick={() => setOpen(false)}>
						{localize('Cancel', 'Hủy')}
					</button>
					<button type="button" disabled={!name.trim() || disabled} onClick={add}>
						{localize('Add section', 'Thêm phần')}
					</button>
				</footer>
			</PopoverContent>
		</Popover>
	);
}
