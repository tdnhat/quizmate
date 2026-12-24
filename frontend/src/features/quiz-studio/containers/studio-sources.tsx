import { useEffect, useState } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { APP_ROUTES as R } from '@/config/app-routes';
import { useSubject } from '@/features/curriculum';
import type { QuizResponse } from '@/features/quizzes';
import { useMyQuizzes } from '@/features/library';
import {
	BankItem,
	MatrixDialog,
	bankSearch,
	BANK_MESSAGES as M,
	bankLevels,
	useBankItems,
	type BankQuestion,
	type BankFilters,
} from '@/features/question-bank';
import { localize as t } from '@/lib/language';
import { questionLabel } from '@/shared/question-labels';
import { QUESTION_TYPES } from '@/shared/types/enums';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
import { LoadError } from '@/shared/ui/load-error';
import { Pagination } from '@/shared/ui/pagination';
import { Skeleton } from '@/shared/ui/skeleton';
import type {
	QuizStudioFormValues,
	StudioQuestionValues,
} from '../configurations/quiz-studio.schema';
import { useQuizDraft } from '../hooks/quiz-studio.queries';
import {
	createEmptyQuestion,
	duplicateQuestion,
	toEducationStageName,
	toStudioQuestion,
} from '../mappers/quiz-studio-form.mapper';
import { StudioContent } from '../views/studio-content.view';

type Props = {
	form: UseFormReturn<QuizStudioFormValues>;
	quizId?: number;
	canImport: boolean;
	templates: boolean;
	switchMode: (templates: boolean) => void;
	pending: BankQuestion[];
	setPending: (rows: BankQuestion[]) => void;
	disabled: boolean;
	onBack: () => void;
	onSettings: () => void;
	onImport: (prepare: () => void) => void;
	onAppend: (rows: StudioQuestionValues[], replaceStarter: boolean) => void;
};
const templatesLabel = t('Templates', 'Đề mẫu');
const frames = [
	{
		name: t('Quick check', 'Kiểm tra nhanh'),
		types: ['SingleChoice', 'SingleChoice', 'TrueFalse'],
	},
	{ name: t('Mixed practice', 'Luyện tập tổng hợp'), types: QUESTION_TYPES },
	{
		name: t('Vocabulary review', 'Ôn tập từ vựng'),
		types: ['Matching', 'FillInTheBlank', 'Ordering', 'MultipleChoice'],
	},
] as const;

function Templates({
	search,
	quizId,
	subjectId,
	disabled,
	append,
}: {
	search: string;
	quizId?: number;
	subjectId: number;
	disabled: boolean;
	append: (rows: StudioQuestionValues[], source?: QuizResponse) => void;
}) {
	const [page, setPage] = useState(1);
	const [source, setSource] = useState<number>();
	const subject = useSubject(subjectId || undefined);
	const list = useMyQuizzes({
		page,
		pageSize: 10,
		search: search.trim() || undefined,
		subjectSlug: subject.data?.slug,
		sortBy: 'createdAt',
		isDescending: true,
	});
	const draft = useQuizDraft(source);
	const matches = frames.filter((frame) =>
		frame.name.toLowerCase().includes(search.trim().toLowerCase()),
	);
	const rows =
		list.data?.items.filter(
			(q) =>
				q.id !== quizId &&
				(!subjectId || q.subjectId === subjectId) &&
				q.status !== 'Archived' &&
				q.questionCount > 0,
		) ?? [];
	return (
		<>
			<h3>{t('Question outlines', 'Bộ khung câu hỏi')}</h3>
			<p>
				{t(
					'Append empty questions without replacing your work.',
					'Thêm câu hỏi trống vào cuối đề, giữ nguyên nội dung đã soạn.',
				)}
			</p>
			{matches.map((frame) => (
				<article key={frame.name}>
					<strong>
						{frame.name} · {frame.types.length} {t('questions', 'câu')}
					</strong>
					<p>{frame.types.map((type) => questionLabel(type)).join(' · ')}</p>
					<Button
						size="sm"
						variant="outline"
						disabled={disabled}
						onClick={() => append(frame.types.map((type) => createEmptyQuestion(type)))}
					>
						{t('Use outline', 'Dùng bộ khung')}
					</Button>
				</article>
			))}
			<h3>{t('Reuse my quizzes', 'Dùng lại đề cá nhân')}</h3>
			{list.isError ? (
				<LoadError mode="inline" onRetry={() => void list.refetch()} />
			) : list.isFetching ? (
				<Skeleton className="h-20" />
			) : rows.length === 0 ? (
				<p>{t('No matching quizzes.', 'Không có đề phù hợp.')}</p>
			) : (
				rows.map((q) => (
					<article key={q.id}>
						<div className="flex flex-wrap items-center justify-between gap-2">
							<strong>
								{q.title} · {q.questionCount} {t('questions', 'câu')}
							</strong>
							<Button
								size="sm"
								variant="outline"
								aria-expanded={source === q.id}
								onClick={() => setSource(source === q.id ? undefined : q.id)}
							>
								{t('Preview', 'Xem trước')}
							</Button>
						</div>
						{source === q.id &&
							(draft.isError ? (
								<LoadError mode="inline" onRetry={() => void draft.refetch()} />
							) : draft.data && !draft.isFetching ? (
								<>
									{draft.data.questions.map((row, i) => (
										<p key={row.id}>
											{i + 1}. {row.text}
										</p>
									))}
									<Button
										disabled={
											disabled ||
											!draft.data.questions.length ||
											(!!subjectId && subjectId !== draft.data.subjectId)
										}
										onClick={() => {
											if (draft.data)
												append(
													draft.data.questions.map((row) =>
														duplicateQuestion(toStudioQuestion(row)),
													),
													draft.data,
												);
										}}
									>
										{t('Append questions', 'Thêm câu vào đề')}
									</Button>
								</>
							) : (
								<Skeleton className="h-16" />
							))}
					</article>
				))
			)}
			{list.data && list.data.totalCount > 10 && (
				<Pagination
					page={page}
					pageSize={10}
					totalCount={list.data.totalCount}
					onPageChange={setPage}
				/>
			)}
		</>
	);
}

export function StudioSources({
	form,
	canImport,
	templates,
	switchMode,
	pending,
	setPending,
	disabled,
	onBack,
	onSettings,
	onImport,
	onAppend,
	quizId,
}: Props) {
	const subjectId = useWatch({ control: form.control, name: 'subjectId' });
	const title = useWatch({ control: form.control, name: 'title' });
	const questions = useWatch({ control: form.control, name: 'questions' });
	const starter =
		questions.length === 1 &&
		!questions[0].id &&
		!form.getFieldState('questions').isDirty &&
		!questions[0].text.trim() &&
		questions[0].answers.every((a) => !a.text.trim());
	const current = starter ? [] : questions;
	const [filter, setFilter] = useState<BankFilters>({ scope: 'mine', page: 1, pageSize: 10 });
	const [search, setSearch] = useState('');
	const [expanded, setExpanded] = useState<number>();
	const [filtersOpen, setFiltersOpen] = useState(false);
	const [matrix, setMatrix] = useState(false);
	const [generated, setGenerated] = useState<number>();
	const [creating, setCreating] = useState(false);
	const [templateSearch, setTemplateSearch] = useState('');
	const [sortByPoints, setSortByPoints] = useState(false);
	const selectedSubject = pending[0]?.subjectId;
	const subject = useSubject(subjectId || selectedSubject);
	const bank = useBankItems(
		{ ...filter, subjectId: subjectId || selectedSubject || undefined },
		canImport && !templates,
	);
	const rows = bank.data?.items ?? [];
	const tags = [...new Set(rows.flatMap((row) => row.tags))];
	const selected = new Set(pending.map((q) => q.id));
	const available = rows.filter((row) => !selected.has(row.id));
	const allSelected = rows.length > 0 && !available.length;
	const mismatch = !!selectedSubject && subjectId > 0 && subjectId !== selectedSubject;
	const canSubmit =
		!disabled && !!pending.length && !!title.trim() && !mismatch && !!subject.data?.isActive;
	function update(patch: Partial<BankFilters>) {
		setFilter((prev) => ({ ...prev, ...patch, page: 1 }));
	}
	useEffect(() => {
		const timer = setTimeout(() => {
			const parsed = bankSearch(search);
			setFilter((prev) =>
				prev.search === parsed.search && prev.tag === parsed.tag
					? prev
					: { ...prev, ...parsed, page: 1 },
			);
		}, 250);
		return () => clearTimeout(timer);
	}, [search]);
	function add(items: BankQuestion[]) {
		const id = subjectId || selectedSubject || items[0]?.subjectId;
		if (mismatch) return;
		if (!selectedSubject && !subjectId) setFilter((prev) => ({ ...prev, page: 1 }));
		setPending([...pending, ...items.filter((q) => q.subjectId === id && !selected.has(q.id))]);
	}
	function remove(id: number) {
		setPending(pending.filter((q) => q.id !== id));
	}
	function submit() {
		if (!canSubmit || !subject.data || subject.data.id !== selectedSubject) return;
		const chosen = subject.data;
		onImport(() => {
			if (!subjectId) {
				const options = { shouldDirty: true };
				form.setValue('curriculumId', chosen.curriculumId, options);
				form.setValue(
					'educationStage',
					toEducationStageName(chosen.educationStage),
					options,
				);
				form.setValue('gradeId', chosen.gradeId, options);
				form.setValue('subjectId', chosen.id, options);
			}
		});
	}
	const oneSubject = new Set(rows.map((q) => q.subjectId)).size <= 1;
	const activeSearch = templates ? templateSearch : search;
	const showOutline =
		templates || expanded !== undefined || filtersOpen || (pending.length > 0 && !canSubmit);
	return (
		<div
			className="studio-sources"
			data-outline={showOutline}
			onKeyDown={(event) => {
				if (
					event.shiftKey &&
					event.key === 'Enter' &&
					!templates &&
					canSubmit &&
					!creating &&
					!matrix &&
					!document.querySelector('[aria-modal="true"]') &&
					!event.repeat
				) {
					event.preventDefault();
					submit();
				}
			}}
		>
			<header className="source-header sticky top-0 z-30 w-full border-b border-border-control bg-surface">
				<div className="mx-auto flex h-14 max-w-[76rem] flex-wrap items-center justify-between gap-2 px-4 sm:h-16">
					<button
						type="button"
						onClick={onBack}
						className="font-semibold text-brand-strong"
					>
						←{' '}
						<span className="max-lg:sr-only">
							{t('Back to Studio', 'Quay lại Studio')}
						</span>
					</button>
					<h2 className="type-h3 max-sm:text-base!">
						{templates ? (
							templatesLabel
						) : (
							<>
								<span className="hidden lg:inline">
									{t(
										'Choose questions from the question bank',
										'Chọn câu hỏi từ Ngân hàng câu hỏi',
									)}
								</span>
								<span className="hidden sm:max-lg:inline">
									{t('Choose from bank', 'Chọn từ Ngân hàng')}
								</span>
								<span className="sm:hidden">{M.title}</span>
							</>
						)}
					</h2>
					{templates && canImport && (
						<Button variant="outline" onClick={() => switchMode(false)}>
							{M.title}
						</Button>
					)}
					{!templates && canImport && (
						<Button disabled={!canSubmit} onClick={submit}>
							<span className="hidden lg:inline">
								{t('Insert selected questions', 'Chèn câu đã chọn')}
							</span>
							<span className="lg:hidden">{t('Insert', 'Chèn')}</span> (
							{pending.length})
						</Button>
					)}
				</div>
			</header>
			<aside className="source-filters">
				{!templates && canImport && (
					<>
						<p className="hidden lg:block w-full text-sm text-text-secondary">
							{t(
								'Choose questions from the bank to insert directly into the quiz.',
								'Chọn câu hỏi từ Ngân hàng câu hỏi để chèn trực tiếp vào bộ đề.',
							)}
						</p>
						<div className="source-scopes">
							{(['mine', 'public', 'all'] as const).map((scope) => (
								<button
									type="button"
									key={scope}
									aria-pressed={filter.scope === scope}
									onClick={() => update({ scope })}
								>
									<span className="hidden lg:inline">{M.scopes[scope]} </span>
									<span className="hidden lg:inline">(</span>
									{{ mine: 'Mine', public: 'Public', all: 'All' }[scope]}
									<span className="hidden lg:inline">)</span>
								</button>
							))}
						</div>
						<details
							open={filtersOpen}
							onToggle={(e) => setFiltersOpen(e.currentTarget.open)}
						>
							<summary>{t('Filters and tools', 'Bộ lọc và công cụ')}</summary>
							{(tags.length > 0 || filter.tag) && (
								<div className="source-pills">
									{[...new Set([...(filter.tag ? [filter.tag] : []), ...tags])]
										.slice(0, 8)
										.map((tag) => (
											<button
												type="button"
												key={tag}
												aria-pressed={filter.tag === tag}
												onClick={() => {
													const value =
														filter.tag === tag
															? (filter.search ?? '')
															: '#' + tag;
													setSearch(value);
													update(bankSearch(value));
												}}
											>
												#{tag}
											</button>
										))}
								</div>
							)}
							{(['cognitiveLevel', 'questionType'] as const).map((key) => (
								<div key={key}>
									<p>{key === 'cognitiveLevel' ? M.level : M.type}</p>
									<div className="source-pills">
										<button
											type="button"
											aria-pressed={filter[key] == null}
											onClick={() => update({ [key]: undefined })}
										>
											{t('All', 'Tất cả')}
										</button>
										{(key === 'questionType' ? QUESTION_TYPES : bankLevels).map(
											(value, i) => (
												<button
													type="button"
													key={value}
													aria-pressed={filter[key] === i}
													onClick={() => update({ [key]: i })}
												>
													{questionLabel(value)}
												</button>
											),
										)}
									</div>
								</div>
							))}
							<button
								type="button"
								onClick={() => {
									setSearch('');
									setFilter({ scope: 'mine', page: 1, pageSize: 10 });
								}}
							>
								{M.clear}
							</button>
							<Button variant="outline" onClick={() => setCreating(true)}>
								＋ {M.new}
							</Button>
							<Button variant="outline" onClick={() => setMatrix(true)}>
								{M.matrix}
							</Button>
						</details>
						{matrix && (
							<MatrixDialog
								initial={subject.data?.isActive ? subject.data : undefined}
								close={() => setMatrix(false)}
								onGenerated={(id) => {
									setMatrix(false);
									setGenerated(id);
								}}
							/>
						)}
						{generated && (
							<Link
								role="status"
								target="_blank"
								rel="noopener"
								to={R.quizEdit(generated)}
							>
								{t('Open new matrix draft', 'Mở bản nháp vừa tạo từ ma trận')} ↗
							</Link>
						)}
						{creating && (
							<BankItem
								studio
								id={0}
								initialSubjectId={subjectId || selectedSubject}
								close={() => setCreating(false)}
							/>
						)}
					</>
				)}
			</aside>
			<section className="source-results" key={templates ? 'templates' : filter.page}>
				<h2 className="sr-only">
					{canImport
						? t('Question bank & templates', 'Ngân hàng câu hỏi & Đề mẫu')
						: templatesLabel}
				</h2>
				<div
					className={
						!templates && !filtersOpen && !activeSearch ? 'hidden!' : 'source-toolbar'
					}
				>
					<input
						type="search"
						id="studio-source-search"
						value={activeSearch}
						aria-label={templates ? t('Find a template', 'Tìm đề mẫu') : M.search}
						placeholder={
							(templates ? t('Find a template', 'Tìm đề mẫu') : M.search) +
							' · Ctrl+K'
						}
						onChange={(e) =>
							templates
								? setTemplateSearch(e.target.value)
								: setSearch(e.target.value)
						}
					/>
				</div>
				{templates ? (
					<Templates
						key={templateSearch}
						search={templateSearch}
						quizId={quizId}
						subjectId={subjectId || selectedSubject || 0}
						disabled={disabled}
						append={(items, source) => {
							if (source && !subjectId) {
								const options = { shouldDirty: true };
								form.setValue('curriculumId', source.curriculumId, options);
								form.setValue('gradeId', source.gradeId, options);
								form.setValue(
									'educationStage',
									toEducationStageName(source.educationStage),
									options,
								);
								form.setValue('subjectId', source.subjectId, options);
							}
							onAppend(items, starter);
						}}
					/>
				) : (
					canImport && (
						<>
							<div className={filtersOpen ? 'source-toolbar' : 'hidden!'}>
								<button type="button" onClick={onSettings}>
									{subject.data?.name || t('Choose subject', 'Chọn môn học')} ↗
								</button>
								{!!pending.length && (
									<button type="button" onClick={() => setPending([])}>
										{t('Selected', 'Đã chọn')} · {pending.length} ×
									</button>
								)}
							</div>
							{bank.isError ? (
								<LoadError mode="inline" onRetry={() => void bank.refetch()} />
							) : !bank.data ? (
								<Skeleton className="h-32" />
							) : !rows.length ? (
								<p>{M.noQuestions}</p>
							) : (
								<>
									<div className={filtersOpen ? 'source-toolbar' : 'hidden!'}>
										<label className="flex items-center gap-2">
											<Checkbox
												checked={allSelected}
												disabled={!oneSubject}
												onCheckedChange={() =>
													allSelected
														? setPending(
																pending.filter(
																	(q) =>
																		!rows.some(
																			(row) =>
																				row.id === q.id,
																		),
																),
															)
														: add(available)
												}
											/>
											{t('Select page', 'Chọn cả trang')} ({rows.length})
										</label>
										<Button
											variant="outline"
											size="sm"
											disabled={!available.length || !oneSubject}
											onClick={() => {
												const pool = available.slice();
												for (let i = pool.length - 1; i > 0; i--) {
													const j = Math.floor(Math.random() * (i + 1));
													[pool[i], pool[j]] = [pool[j], pool[i]];
												}
												add(pool.slice(0, 5));
											}}
										>
											{t('Random', 'Chọn ngẫu nhiên')}{' '}
											{Math.min(5, available.length)}{' '}
											{t('on page', 'trên trang')}
										</Button>
										<button
											type="button"
											aria-pressed={sortByPoints}
											onClick={() => setSortByPoints(!sortByPoints)}
										>
											{t('Points', 'Điểm')} {sortByPoints ? '↓' : '↕'}
										</button>
									</div>
									{!oneSubject && (
										<p>
											{t(
												'Select one question to filter by subject.',
												'Chọn một câu để lọc các câu cùng môn.',
											)}
										</p>
									)}
									{(sortByPoints
										? [...rows].sort((a, b) => b.points - a.points)
										: rows
									).map((row) => (
										<article key={row.id} data-selected={selected.has(row.id)}>
											<div className="flex flex-wrap items-center gap-2">
												<Checkbox
													aria-label={
														t('Select question', 'Chọn câu') +
														' Q-' +
														row.id
													}
													checked={selected.has(row.id)}
													onCheckedChange={() =>
														selected.has(row.id)
															? remove(row.id)
															: add([row])
													}
												/>
												<div className="flex min-w-0 flex-1 flex-col gap-1.5">
													<div className="flex flex-wrap items-center gap-1.5 max-sm:hidden">
														<span className="inline-flex items-center rounded-full bg-brand-subtle px-2.5 py-0.5 text-[11px] font-semibold text-brand-strong">
															{row.questionType}
														</span>
														<span className="inline-flex items-center rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-text-secondary">
															{row.cognitiveLevel}
														</span>
													</div>
													<StudioContent question={row} />
												</div>
												<div
													className={
														filtersOpen
															? 'flex flex-wrap gap-2'
															: 'hidden'
													}
												>
													<button
														type="button"
														className="font-mono"
														aria-expanded={expanded === row.id}
														aria-controls="source-outline"
														onClick={() => {
															const next =
																expanded === row.id
																	? undefined
																	: row.id;
															setExpanded(next);
															if (next !== undefined)
																requestAnimationFrame(() =>
																	document
																		.getElementById(
																			'source-outline',
																		)
																		?.focus(),
																);
														}}
													>
														{expanded === row.id
															? t('Close preview', 'Đóng xem trước')
															: t('Preview', 'Xem trước')}{' '}
														· Q-{row.id}
													</button>
													<span
														className="min-w-0 flex-1 truncate"
														title={row.subjectName}
													>
														{row.topicName || row.subjectName}
													</span>

													<span>{questionLabel(row.cognitiveLevel)}</span>
													<span>
														{row.points} {t('pts', 'điểm')}
													</span>
													<button
														className="ml-auto max-sm:hidden"
														type="button"
														aria-pressed={selected.has(row.id)}
														onClick={() =>
															selected.has(row.id)
																? remove(row.id)
																: add([row])
														}
													>
														{selected.has(row.id)
															? t('✓ Selected', '✓ Đã chọn')
															: t('+ Add to quiz', '＋ Thêm vào đề')}
													</button>
												</div>
											</div>
											<div
												className={filtersOpen ? 'source-prompt' : 'hidden'}
											>
												<details>
													<summary className="cursor-pointer text-sm font-medium text-brand-strong">
														{t('Answers', 'Đáp án')}
													</summary>
													<ol>
														{[...row.answers]
															.sort(
																(a, b) =>
																	(a.orderIndex ?? 0) -
																	(b.orderIndex ?? 0),
															)
															.map((answer, i) => (
																<li
																	key={answer.id}
																	data-correct={answer.isCorrect}
																>
																	{String.fromCharCode(65 + i)}.{' '}
																	{answer.text}
																	{answer.matchText &&
																		' → ' + answer.matchText}
																	{answer.isCorrect ? ' ✓' : ''}
																</li>
															))}
													</ol>
												</details>
											</div>
										</article>
									))}
									<Pagination
										page={filter.page}
										pageSize={10}
										totalCount={bank.data.totalCount}
										onPageChange={(page) => setFilter({ ...filter, page })}
									/>
								</>
							)}
						</>
					)
				)}
			</section>
			<aside
				id="source-outline"
				tabIndex={-1}
				className={showOutline ? 'source-outline' : 'hidden!'}
			>
				{!templates &&
					expanded !== undefined &&
					rows.some((row) => row.id === expanded) && (
						<section className="rounded-container border border-brand-border bg-surface p-4">
							<h2>{t('Preview', 'Xem trước')}</h2>
							<BankItem
								key={expanded}
								studio
								id={expanded}
								close={() => {
									setExpanded(undefined);
									remove(expanded);
								}}
							/>
						</section>
					)}
				{!!pending.length && (
					<>
						<h2>
							{t('Pending', 'Chờ thêm vào đề')} ({pending.length})
						</h2>
						<ol>
							{pending.map((q, i) => (
								<li key={q.id}>
									<button
										type="button"
										className="float-right"
										aria-label={t('Remove', 'Bỏ chọn') + ' Q-' + q.id}
										onClick={() => remove(q.id)}
									>
										×
									</button>
									<p>
										＋ {t('Question', 'Câu')} {current.length + i + 1} · Q-
										{q.id} · +{q.points}
									</p>
									<strong>{q.text}</strong>
								</li>
							))}
						</ol>
					</>
				)}
				<h2>{t('Current quiz', 'Đề đang biên soạn')}</h2>
				<p>
					{current.length} {t('questions', 'câu hỏi')} ·{' '}
					{current.reduce((sum, q) => sum + Number(q.points || 0), 0)} {t('pts', 'điểm')}
				</p>
				<ol>
					{current.map((q, i) => (
						<li key={q.clientKey}>
							<p>
								{t('Question', 'Câu')} {i + 1} · {q.points} {t('pts', 'điểm')}
							</p>
							<strong>{q.text || questionLabel(q.questionType)}</strong>
						</li>
					))}
				</ol>
				<div className="source-confirm">
					{!templates && (
						<>
							{mismatch ? (
								<p role="alert">
									{t(
										'Clear questions from the previous subject.',
										'Bỏ chọn các câu của môn trước.',
									)}
								</p>
							) : !title.trim() && pending.length > 0 ? (
								<p>
									{t(
										'Enter a quiz title above before importing.',
										'Nhập tiêu đề ở đầu trang trước khi thêm câu.',
									)}
								</p>
							) : null}
							{subject.isError && (
								<LoadError mode="inline" onRetry={() => void subject.refetch()} />
							)}
							<Button disabled={!canSubmit} onClick={submit}>
								{t('Confirm', 'Xác nhận thêm')} {pending.length}{' '}
								{t('questions', 'câu vào đề')} ⇧↵
							</Button>
						</>
					)}
					<Button variant="secondary" onClick={onBack}>
						{t('Return to editor', 'Quay lại biên soạn')} ↗
					</Button>
				</div>
			</aside>
		</div>
	);
}
