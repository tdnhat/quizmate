import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { localize as t } from '@/lib/language';

import { SelectField, SelectOption } from '@/shared/ui/select-field';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '@/config/app-routes';
import { SubjectPickerContainer, useTopics, type SubjectResponse } from '@/features/curriculum';
import { toEducationStageName } from '@/features/quiz-studio';
import { EDUCATION_STAGE_VALUES } from '@/shared/types/enums';
import { getApiErrorMessage, isApiError } from '@/shared/api/api-error';
import { AlertCircle } from '@/shared/icons';
import { FormDialog } from '@/shared/ui/form-dialog';
import { Input } from '@/shared/ui/input';
import { Button } from '@/shared/ui/button';
import { LoadError } from '@/shared/ui/load-error';
import { M } from '../configurations/messages.const';
import type { Rule, Scope } from '../models/question-bank';
import { emptyRule, overlaps, validCount, previewFilters } from '../utils/rules.utility';
import { useBankMutations, useItems } from '../hooks/question-bank.queries';
import { Criteria, ScopeField } from '../views/filters.view';

const levels = ['Remember', 'Understand', 'Apply', 'Analyze'] as const;
const blankRow = () => ({ topicId: null as number | null, counts: [0, 0, 0, 0] });
function RulePreview({ rule, scope, subjectId }: { rule: Rule; scope: Scope; subjectId?: number }) {
	const matches = useItems(
		previewFilters(rule, scope, subjectId),
		!!subjectId && validCount(rule.count),
	);
	if (!subjectId || !validCount(rule.count)) return null;
	if (matches.isError) return <LoadError mode="inline" onRetry={() => void matches.refetch()} />;
	return (
		<p role="status" className="self-center text-sm font-medium text-text-secondary">
			{matches.data ? M.available(matches.data.totalCount, rule.count) : M.counting}
			{matches.data && matches.data.totalCount < rule.count && (
				<span className="block text-danger">{M.shortage}</span>
			)}
		</p>
	);
}
export function MatrixDialog({
	close,
	initial,
	onGenerated,
}: {
	initial?: SubjectResponse;
	close: () => void;
	onGenerated?: (id: number) => void;
}) {
	const navigate = useNavigate();
	const [title, setTitle] = useState('');
	const [scope, setScope] = useState<Scope>('all');
	const [subject, setSubject] = useState<SubjectResponse | null>(initial ?? null);
	const topics = useTopics(subject?.id);
	const [advanced, setAdvanced] = useState(false);
	const [custom, set] = useState<Rule[]>([emptyRule()]);
	const [grid, setGrid] = useState([blankRow()]);
	const cells = grid.flatMap((row, rowIndex) =>
		row.counts.flatMap((count, column) => (count === 0 ? [] : [{ rowIndex, column }])),
	);
	const rules: Rule[] = advanced
		? custom
		: grid.flatMap(({ topicId, counts }) =>
				counts.flatMap((count, cognitiveLevel) =>
					count === 0 ? [] : [{ topicId, questionType: null, count, cognitiveLevel }],
				),
			);

	const { generate } = useBankMutations();
	const update = (index: number, patch: Partial<Rule>) => {
		if (generate.error) generate.reset();
		set((rows) => rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));
	};
	const errorRef = useRef<HTMLDivElement>(null);
	const error = generate.error;
	const shortage = isApiError(error) ? error.matrixShortage : undefined;
	const failedRule = shortage && rules[shortage.ruleIndex];
	const failedCell = !advanced && shortage ? cells[shortage.ruleIndex] : undefined;
	const topicName = topics.data?.find((topic) => topic.id === failedRule?.topicId)?.name;
	const levelName =
		failedRule?.cognitiveLevel != null ? levels[failedRule.cognitiveLevel] : undefined;
	const matrixError = (() => {
		if (!error || shortage) return null;
		const message = isApiError(error)
			? (error.detail ?? error.message)
			: getApiErrorMessage(error);
		const match = /requested (\d+), found (\d+)/i.exec(message);
		return match
			? M.insufficientQuestions(Number(match[1]), Number(match[2]))
			: getApiErrorMessage(error);
	})();
	useEffect(() => {
		if (error) errorRef.current?.focus();
	}, [error]);
	const valid =
		rules.length > 0 &&
		!!subject &&
		!!title.trim() &&
		rules.every(
			(r) =>
				validCount(r.count) &&
				(r.topicId === null || topics.data?.some((t) => t.id === r.topicId && t.isActive)),
		);
	const phone = useMediaQuery('(max-width: 39.999rem)');
	const compact = useMediaQuery('(max-width: 63.999rem)');
	const matrixRowCols =
		grid.length > 1
			? 'sm:grid-cols-[minmax(10rem,2fr)_repeat(4,minmax(0,1fr))_minmax(6rem,auto)]'
			: 'sm:grid-cols-[minmax(10rem,2fr)_repeat(4,minmax(0,1fr))]';
	return (
		<FormDialog
			headerSubmit={!phone}
			backLabel={`← ${t('Create quiz', 'Tạo đề')}`}
			singleSubmit={phone}
			open
			title={
				compact
					? t('Quiz matrix', 'Ma trận đề thi')
					: t('Generate quiz from matrix', 'Sinh bộ đề từ ma trận')
			}
			className={`${onGenerated ? 'studio-workbench-overlay' : ''} h-dvh max-h-dvh w-full max-w-full min-w-0 rounded-none bg-background-default md:max-w-full max-sm:inset-0 max-sm:left-0 max-sm:right-0 max-sm:top-0 max-sm:bottom-0 max-sm:translate-x-0 max-sm:translate-y-0 max-sm:px-3 sm:px-[max(1.5rem,calc((100vw-68rem)/2))]`}
			scrollBody
			submitText={
				phone
					? t('Generate quiz', 'Sinh bộ đề')
					: compact
						? t('Generate', 'Sinh đề')
						: t('Generate quiz', 'Sinh bộ đề')
			}
			submitDisabled={!valid}
			isDirty={
				!!title ||
				subject?.id !== initial?.id ||
				scope !== 'all' ||
				grid.length > 1 ||
				grid.some((row) => row.topicId !== null || row.counts.some((c) => c !== 0)) ||
				custom.length > 1 ||
				JSON.stringify(custom[0]) !== JSON.stringify(emptyRule())
			}
			isSubmitting={generate.isPending}
			onOpenChange={(o) => {
				if (!o) close();
			}}
			onSubmit={() => {
				if (!valid || !subject) return;
				generate.mutate(
					{
						title: title.trim(),
						scope,
						subjectId: subject.id,
						gradeId: subject.gradeId,
						curriculumId: subject.curriculumId,
						educationStage:
							EDUCATION_STAGE_VALUES[toEducationStageName(subject.educationStage)],
						rules,
					},
					{
						onSuccess: (id) =>
							onGenerated ? onGenerated(id) : navigate(APP_ROUTES.quizEdit(id)),
					},
				);
			}}
		>
			{error && (
				<div
					id="matrix-error"
					role="alert"
					tabIndex={-1}
					ref={errorRef}
					className="flex items-start gap-3 rounded-container border border-danger bg-danger-subtle p-4 text-sm text-danger-foreground wrap-anywhere"
				>
					<AlertCircle
						className="mt-0.5 size-5 shrink-0 text-danger"
						aria-hidden="true"
					/>
					<div className="min-w-0">
						{shortage ? (
							<>
								<strong className="hidden lg:block">
									{t(
										'Not enough questions in the question bank (400 Bad Request)',
										'Không đủ câu hỏi trong Ngân hàng (400 Bad Request)',
									)}
								</strong>
								<span className="hidden sm:max-lg:inline">
									{t('Error 400: ', 'Trạng thái lỗi 400: ')}
								</span>
								<span className="sm:hidden">400: </span>
								<span className="max-sm:hidden">
									{t('Topic', 'Chủ đề')}{' '}
									<span className="hidden lg:inline">“</span>
									{topicName || M.any}
									<span className="hidden lg:inline">”</span>{' '}
								</span>
								{levelName && (
									<>
										<span className="max-sm:hidden">{t('level', 'mức')} </span>
										<strong>{levelName}</strong>{' '}
									</>
								)}
								<span className="lg:hidden">
									{t('only has', 'chỉ còn')} {shortage.available}/
									{shortage.requested} {t('questions', 'câu')}
									<span className="sm:hidden"> {t('available', 'khả dụng')}</span>
									.
								</span>
								<span className="hidden lg:inline">
									{t(
										`requires ${shortage.requested} questions but only ${shortage.available} are available. Reduce the count or add more questions.`,
										`yêu cầu ${shortage.requested} câu nhưng chỉ còn ${shortage.available} câu khả dụng. Vui lòng giảm số lượng hoặc bổ sung thêm câu hỏi.`,
									)}
								</span>
							</>
						) : (
							matrixError
						)}
					</div>
				</div>
			)}
			<fieldset disabled={generate.isPending} className="min-w-0 space-y-4 p-1">
				<div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]">
					<label className="grid content-start gap-2">
						{M.name}
						<Input
							required
							maxLength={200}
							value={title}
							onChange={(e) => {
								if (generate.error) generate.reset();
								setTitle(e.target.value);
							}}
						/>
					</label>
					<SubjectPickerContainer
						idPrefix="matrix"
						subjectId={subject?.id}
						onSubjectChange={(s) => {
							if (generate.error) generate.reset();
							if (s?.id !== subject?.id) {
								setGrid((rows) => rows.map((r) => ({ ...r, topicId: null })));
								set((rows) => rows.map((r) => ({ ...r, topicId: null })));
							}
							setSubject(s);
						}}
					/>
					<ScopeField
						value={scope}
						change={(nextScope) => {
							if (generate.error) generate.reset();
							setScope(nextScope);
						}}
					/>
				</div>
				{topics.isError && (
					<LoadError mode="inline" onRetry={() => void topics.refetch()} />
				)}
				<div className="flex flex-wrap gap-2">
					{[false, true].map((mode) => (
						<Button
							type="button"
							key={String(mode)}
							variant={advanced === mode ? 'default' : 'outline'}
							aria-pressed={advanced === mode}
							onClick={() => {
								generate.reset();
								setAdvanced(mode);
							}}
						>
							{mode
								? t('Detailed rules', 'Quy tắc chi tiết')
								: t('Matrix', 'Ma trận')}
						</Button>
					))}
				</div>
				{!advanced ? (
					<>
						<div className="divide-y divide-border-default overflow-hidden rounded-container border border-border-default bg-surface">
							<div
								aria-hidden="true"
								className={`hidden sm:grid ${matrixRowCols} items-center gap-3 bg-surface-subtle px-4 py-3 text-xs font-bold text-text-secondary lg:uppercase`}
							>
								<span>{M.topic}</span>
								{levels.map((level, index) => (
									<span key={level} className="text-center">
										{compact ? ['Rem', 'Und', 'App', 'Ana'][index] : level}
									</span>
								))}
							</div>
							{grid.map((row, i) => (
								<div
									key={i}
									className={`grid grid-cols-2 items-center gap-3 p-4 ${matrixRowCols}`}
								>
									<label className="col-span-2 min-w-0 text-sm font-medium sm:col-span-1">
										<span className="sr-only">{M.topic}</span>
										<SelectField
											disabled={!subject}
											value={row.topicId ?? ''}
											onChange={(v) => {
												generate.reset();
												setGrid((rows) =>
													rows.map((r, k) =>
														k === i
															? { ...r, topicId: Number(v) || null }
															: r,
													),
												);
											}}
										>
											<SelectOption value="">{M.any}</SelectOption>
											{topics.data
												?.filter((t) => t.isActive)
												.map((t) => (
													<SelectOption key={t.id} value={t.id}>
														{t.name}
													</SelectOption>
												))}
										</SelectField>
									</label>
									{levels.map((level, j) => (
										<div key={level} className="min-w-0">
											<label className="flex min-w-0 items-center justify-between gap-1 text-xs font-medium max-sm:rounded-control max-sm:bg-surface-subtle max-sm:p-2 max-sm:flex-col max-sm:items-stretch sm:justify-center">
												<span className="truncate sm:sr-only">{level}</span>
												<Input
													className="w-full max-w-20 text-center tabular-nums max-sm:max-w-none max-sm:px-1 aria-invalid:border-2 aria-invalid:border-danger aria-invalid:bg-danger-subtle aria-invalid:font-bold aria-invalid:text-danger-foreground"
													aria-invalid={
														failedCell?.rowIndex === i &&
														failedCell.column === j
													}
													aria-describedby={
														failedCell?.rowIndex === i &&
														failedCell.column === j
															? 'matrix-error'
															: undefined
													}
													type="number"
													min={0}
													max={100}
													value={row.counts[j] || ''}
													placeholder="0"
													onChange={(event) => {
														const count = event.target.valueAsNumber;
														generate.reset();
														setGrid((rows) =>
															rows.map((r, k) =>
																k === i
																	? {
																			...r,
																			counts: r.counts.map(
																				(c, l) =>
																					j === l
																						? Number.isNaN(
																								count,
																							)
																							? 0
																							: count
																						: c,
																			),
																		}
																	: r,
															),
														);
													}}
												/>
											</label>
											{row.counts[j] !== 0 && (
												<RulePreview
													rule={{
														topicId: row.topicId,
														count: row.counts[j],
														cognitiveLevel: j,
														questionType: null,
													}}
													scope={scope}
													subjectId={subject?.id}
												/>
											)}
										</div>
									))}
									{grid.length > 1 && (
										<Button
											className="justify-self-end whitespace-nowrap"
											type="button"
											size="sm"
											variant="outline"
											onClick={() => {
												generate.reset();
												setGrid((rows) => rows.filter((_, k) => k !== i));
											}}
										>
											{M.drop}
										</Button>
									)}
								</div>
							))}
						</div>
						<Button
							type="button"
							variant="outline"
							onClick={() => {
								generate.reset();
								setGrid([...grid, blankRow()]);
							}}
						>
							{M.add}
						</Button>
					</>
				) : (
					<>
						{rules.map((r, i) => (
							<fieldset
								key={i}
								aria-invalid={shortage?.ruleIndex === i}
								aria-describedby={
									shortage?.ruleIndex === i ? 'matrix-error' : undefined
								}
								className="aria-invalid:border-danger grid min-w-0 gap-4 rounded-container border border-border-control bg-surface p-4 sm:grid-cols-2"
							>
								<legend className="px-2 font-bold text-brand-strong">
									{M.rule} {i + 1}
								</legend>
								<label>
									{M.topic}
									<SelectField
										disabled={!subject}
										value={r.topicId ?? ''}
										onChange={(e) => update(i, { topicId: Number(e) || null })}
									>
										<SelectOption value="">{M.any}</SelectOption>
										{topics.data
											?.filter((t) => t.isActive)
											.map((t) => (
												<SelectOption key={t.id} value={t.id}>
													{t.name}
												</SelectOption>
											))}
									</SelectField>
								</label>
								<Criteria value={r} change={(k, v) => update(i, { [k]: v })} />
								<label>
									{M.count}
									<Input
										type="number"
										min={1}
										max={100}
										required
										value={Number.isNaN(r.count) ? '' : r.count}
										onChange={(e) =>
											update(i, { count: e.target.valueAsNumber })
										}
									/>
								</label>
								<RulePreview rule={r} subjectId={subject?.id} scope={scope} />
								{rules.length > 1 && (
									<Button
										type="button"
										variant="outline"
										onClick={() => {
											if (generate.error) generate.reset();
											set((rows) => rows.filter((_, j) => j !== i));
										}}
									>
										{M.drop}
									</Button>
								)}
							</fieldset>
						))}
						<Button
							type="button"
							variant="outline"
							onClick={() => {
								if (generate.error) generate.reset();
								set([...rules, emptyRule()]);
							}}
						>
							{M.add}
						</Button>
					</>
				)}
				{overlaps(rules) && <p className="text-sm">{M.overlap}</p>}
			</fieldset>
			<p
				className="type-h3 rounded-control bg-brand-subtle p-3 text-brand-on-subtle"
				role="status"
			>
				{M.total} {rules.reduce((n, r) => n + (r.count || 0), 0)}
			</p>
		</FormDialog>
	);
}
