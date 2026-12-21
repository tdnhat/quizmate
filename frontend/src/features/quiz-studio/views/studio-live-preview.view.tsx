import { useMemo, useState } from 'react';
import { AnswerInputView, type AnswerValue } from '@/features/quizzes';
import { localize } from '@/lib/language';
import { ChevronLeft, ChevronRight, Monitor, RefreshCw, Smartphone } from '@/shared/icons';
import { StudioContent } from './studio-content.view';
import { QuestionMedia } from '@/shared/ui/question-content';
import { QUIZ_STUDIO_MESSAGES as M } from '../configurations/messages.const';
import type { StudioQuestionValues } from '../configurations/quiz-studio.schema';

interface Props {
	quizTitle: string;
	timeMinutes: number | null;
	questions: StudioQuestionValues[];
	active: number;
	onSelect: (index: number) => void;
}

export function StudioLivePreviewView({
	quizTitle,
	timeMinutes,
	questions,
	active,
	onSelect,
}: Props) {
	const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
	const [responses, setResponses] = useState<Record<string, AnswerValue>>({});

	const current = questions[active];
	const responseKey = current && [current.clientKey, current.questionType].join('/');
	const response = responses[responseKey];
	const setResponse = (value: AnswerValue) =>
		setResponses((prev) => ({ ...prev, [responseKey]: value }));

	// Project deterministically so typing never reshuffles options or matching targets.
	const previewQuestion = useMemo(() => {
		if (!current) return undefined;
		const { questionType, text, contentFormat, imageUrl, audioUrl } = current;
		const labels =
			questionType === 'FillInTheBlank' ? [] : current.answers.map((answer) => answer.text);
		const options =
			questionType === 'Matching'
				? [
						...new Set(
							current.answers
								.map((answer) => answer.matchText.trim())
								.filter(Boolean),
						),
					]
				: [];
		return {
			id: current.clientKey,
			codeInput: current.codeInput,
			questionType,
			text,
			contentFormat,
			imageUrl: imageUrl ?? null,
			audioUrl: audioUrl ?? null,
			answers: labels.map((label, i) => ({ id: current.answers[i].clientKey, text: label })),
			matchOptions: options,
		};
	}, [current]);

	const pageNumbers = useMemo(() => {
		const total = questions.length;
		if (total <= 10) return Array.from({ length: total }, (_, i) => i);
		const set = new Set<number>([0, total - 1, active, active - 1, active + 1]);
		return Array.from(set)
			.filter((i) => i >= 0 && i < total)
			.sort((a, b) => a - b);
	}, [active, questions.length]);

	return (
		<aside
			aria-label={M.preview.title}
			className="studio-live hidden min-h-0 min-w-0 flex-col border-l border-[var(--studio-border)] bg-[var(--studio-bg-deep)] xl:flex"
		>
			<header>
				<div>
					<h2>{M.preview.title}</h2>
					<p>
						<strong>● LIVE</strong> · {localize('Student view', 'Xem trước (Học sinh)')}
					</p>
				</div>
				<div className="flex items-center gap-2">
					<div className="inline-flex items-center rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] p-0.5">
						<button
							type="button"
							aria-pressed={viewport === 'desktop'}
							onClick={() => setViewport('desktop')}
							className={`inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium transition-colors ${
								viewport === 'desktop'
									? 'bg-[var(--studio-hover)] text-[var(--studio-ink)]'
									: 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
							}`}
						>
							<Monitor className="size-3.5" aria-hidden="true" />
							<span>Desktop</span>
						</button>
						<button
							type="button"
							aria-pressed={viewport === 'mobile'}
							onClick={() => setViewport('mobile')}
							className={`inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-medium transition-colors ${
								viewport === 'mobile'
									? 'bg-[var(--studio-hover)] text-[var(--studio-ink)]'
									: 'text-[var(--studio-ink-muted)] hover:text-[var(--studio-ink)]'
							}`}
						>
							<Smartphone className="size-3.5" aria-hidden="true" />
							<span>Mobile</span>
						</button>
					</div>
					<button
						type="button"
						onClick={() => setResponses({})}
						title={localize('Reset preview answers', 'Xóa đáp án thử')}
						aria-label={localize('Reset preview answers', 'Xóa đáp án thử')}
						className="inline-flex size-8 items-center justify-center rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] text-[var(--studio-ink-muted)] transition-colors hover:bg-[var(--studio-hover)] hover:text-[var(--studio-ink)]"
					>
						<RefreshCw className="size-3.5" aria-hidden="true" />
					</button>
				</div>
			</header>

			<div className="studio-dot-grid min-h-0 flex-1 overflow-y-auto px-4 py-6">
				<div
					className={`studio-paper mx-auto w-full rounded-[var(--studio-radius-lg)] border border-[var(--studio-border-strong)] bg-[var(--studio-surface)] transition-[max-width] duration-150 ${
						viewport === 'mobile' ? 'max-w-[375px]' : 'max-w-xl'
					}`}
				>
					<div className="border-b border-[var(--studio-border)] px-5 py-4 text-left">
						<h3 className="font-mono text-[11px] uppercase tracking-wider text-[var(--studio-ink-muted)]">
							{quizTitle.trim() || M.untitled}
						</h3>
						<p className="mt-1 text-[11px] tabular-nums text-[var(--studio-ink-subtle)]">
							{timeMinutes ? `${timeMinutes} ${localize('min', 'phút')} · ` : ''}
							{M.preview.progress(active + 1, questions.length)}
							{current ? ` · ${current.points} ${localize('pts', 'điểm')}` : ''}
						</p>
					</div>

					{previewQuestion ? (
						<div className="studio-katex-preview min-w-0 space-y-4 p-5 [overflow-wrap:anywhere]">
							<div className="studio-stem">
								<StudioContent
									question={{
										...previewQuestion,
										text:
											localize(
												`Question ${active + 1}. `,
												`Câu ${active + 1}. `,
											) + previewQuestion.text,
									}}
								/>
							</div>
							<QuestionMedia question={previewQuestion} />
							{['SingleChoice', 'TrueFalse', 'MultipleChoice'].includes(
								previewQuestion.questionType,
							) ? (
								<div className="studio-trial">
									{previewQuestion.answers.map(({ id, text }, index) => {
										const multiple = current.questionType === 'MultipleChoice';
										const selected =
											response?.kind === 'choice'
												? response.answerIds.filter((key) =>
														previewQuestion.answers.some(
															(answer) => answer.id === key,
														),
													)
												: [];
										const label =
											current.questionType === 'TrueFalse'
												? text === 'True'
													? localize('True', 'Đúng')
													: localize('False', 'Sai')
												: text;
										return (
											<label key={id}>
												<input
													className="studio-option-key"
													type={multiple ? 'checkbox' : 'radio'}
													name="studio-trial"
													checked={selected.includes(id)}
													onChange={(event) =>
														setResponse({
															kind: 'choice',
															answerIds: !multiple
																? [id]
																: event.target.checked
																	? [...selected, id]
																	: selected.filter(
																			(item) => item !== id,
																		),
														})
													}
												/>
												<span>
													{String.fromCharCode(65 + index)}. {label}
												</span>
											</label>
										);
									})}
								</div>
							) : (
								<AnswerInputView
									hideEmptyMatchClear
									question={previewQuestion}
									value={response}
									onChange={setResponse}
								/>
							)}
						</div>
					) : (
						<p className="py-8 text-center text-sm text-[var(--studio-ink-muted)]">
							{M.preview.empty}
						</p>
					)}

					{questions.length > 0 && (
						<div className="space-y-3 border-t border-[var(--studio-border)] px-5 py-4">
							<div className="flex items-center justify-between gap-2">
								<button
									type="button"
									disabled={active <= 0}
									onClick={() => onSelect(active - 1)}
									className="inline-flex items-center min-h-7 gap-1 disabled:opacity-45 rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-[var(--studio-bg)] px-2.5 text-xs shadow-none hover:bg-[var(--studio-hover)]"
								>
									<ChevronLeft className="size-3.5" aria-hidden="true" />
									{M.preview.previous}
								</button>
								<span className="font-mono text-xs tabular-nums text-[var(--studio-ink-muted)]">
									{active + 1} / {questions.length}
								</span>
								<button
									type="button"
									disabled={active + 1 >= questions.length}
									onClick={() => onSelect(active + 1)}
									className="inline-flex items-center min-h-7 gap-1 disabled:opacity-45 rounded-[var(--studio-radius-sm)] border border-[var(--studio-border-strong)] bg-[var(--studio-bg)] px-2.5 text-xs shadow-none hover:bg-[var(--studio-hover)]"
								>
									{M.preview.next}
									<ChevronRight className="size-3.5" aria-hidden="true" />
								</button>
							</div>
							<div className="flex flex-wrap items-center justify-center gap-1">
								{pageNumbers.map((idx, pos) => {
									const prev = pageNumbers[pos - 1];
									const hasGap = prev !== undefined && idx - prev > 1;
									const isCurrent = idx === active;
									return (
										<span key={idx} className="inline-flex items-center gap-1">
											{hasGap && (
												<span
													aria-hidden="true"
													className="px-0.5 text-[11px] text-[var(--studio-ink-subtle)]"
												>
													…
												</span>
											)}
											<button
												type="button"
												onClick={() => onSelect(idx)}
												aria-current={isCurrent ? 'page' : undefined}
												className={`inline-flex size-7 items-center justify-center rounded border font-mono text-[11px] font-medium tabular-nums transition-colors ${
													isCurrent
														? 'border-[var(--studio-accent)] bg-[var(--studio-accent-soft)] text-[var(--studio-accent-bright)]'
														: 'border-[var(--studio-border)] bg-[var(--studio-bg)] text-[var(--studio-ink-muted)] hover:border-[var(--studio-border-strong)] hover:text-[var(--studio-ink)]'
												}`}
											>
												{idx + 1}
											</button>
										</span>
									);
								})}
							</div>
						</div>
					)}
				</div>
			</div>
		</aside>
	);
}
