import * as React from 'react';
import { ArrowLeft, Plus, Rocket, Save, Sparkles, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { isApiError } from '@/shared/api/api-error';
import { useUnsavedChanges } from '@/shared/hooks/use-unsaved-changes';
import { cn } from '@/shared/lib/cn';
import {
	Alert,
	Button,
	Card,
	ConfirmDialog,
	Dialog,
	DialogContent,
	FieldWrapper,
	Input,
	LoadError,
	Select,
	ShellSkeleton,
	Textarea,
} from '@/shared/ui';
import { StudioAiPanel } from './components/studio-ai-panel';
import {
	usePublishQuizMutation,
	usePublishValidationQuery,
	useSaveDraftMutation,
	useStudioDraftQuery,
	type StudioQuestionDraft,
} from './studio.api';

/**
 * 08.04–08.06 & 08.10–08.12: Focused Studio Editor with Autosave, `expectedDraftVersion` conflict banner,
 * responsive `Trợ lý AI`, and Publish checklist.
 */
export default function StudioEditorPage() {
	const { id: quizId } = useParams();
	const { data: draft, isLoading, isError, refetch } = useStudioDraftQuery(quizId);
	const saveDraft = useSaveDraftMutation(quizId);
	const publishMutation = usePublishQuizMutation(quizId);

	const [title, setTitle] = React.useState('');
	const [questions, setQuestions] = React.useState<StudioQuestionDraft[]>([]);
	const [activeIndex, setActiveIndex] = React.useState(0);
	const [version, setVersion] = React.useState<number | undefined>(undefined);
	const [isDirty, setIsDirty] = React.useState(false);
	const [conflictDetected, setConflictDetected] = React.useState(false);
	const [aiOpen, setAiOpen] = React.useState(false);
	const [publishOpen, setPublishOpen] = React.useState(false);
	const [publishedSuccess, setPublishedSuccess] = React.useState(false);

	const { data: validation } = usePublishValidationQuery(quizId, publishOpen);

	useUnsavedChanges(isDirty);

	React.useEffect(() => {
		if (draft) {
			setTitle(draft.title);
			setQuestions(draft.questions ?? []);
			setVersion(draft.version);
			setIsDirty(false);
			setConflictDetected(false);
		}
	}, [draft]);

	if (isLoading) return <ShellSkeleton />;
	if (isError || !draft || !quizId) {
		return (
			<div className="flex min-h-dvh items-center justify-center p-6">
				<LoadError kind="not-found" title="Không tìm thấy bộ đề trong Studio" />
			</div>
		);
	}

	const currentQuestion = questions[activeIndex];

	const handleSave = () => {
		saveDraft.mutate(
			{
				title: title.trim() || draft.title,
				description: draft.description,
				subjectId: draft.subjectId,
				passingScore: draft.passingScore,
				isPublic: draft.isPublic,
				expectedDraftVersion: version,
				questions,
			},
			{
				onSuccess: (res) => {
					setVersion(res.version);
					setIsDirty(false);
					setConflictDetected(false);
					toast.success(`Đã lưu bản nháp · ${questions.length} câu`);
				},
				onError: (err) => {
					if (isApiError(err) && err.status === 409) {
						setConflictDetected(true);
					} else {
						toast.error(isApiError(err) ? err.message : 'Chưa lưu được bản nháp.');
					}
				},
			},
		);
	};

	const addQuestion = () => {
		const next: StudioQuestionDraft = {
			text: '',
			questionType: 'SingleChoice',
			cognitiveLevel: 'Remember',
			points: 1,
			answers: [
				{ text: '', isCorrect: true },
				{ text: '', isCorrect: false },
			],
		};
		setQuestions((prev) => [...prev, next]);
		setActiveIndex(questions.length);
		setIsDirty(true);
	};

	const updateCurrentQuestion = (patch: Partial<StudioQuestionDraft>) => {
		setQuestions((prev) => prev.map((q, i) => (i === activeIndex ? { ...q, ...patch } : q)));
		setIsDirty(true);
	};

	return (
		<div className="flex h-dvh flex-col">
			{/* Top Studio Bar */}
			<header className="sticky top-0 z-30 flex shrink-0 flex-col gap-2 border-b border-border-subtle bg-surface-default px-3 py-2.5 sm:h-16 sm:flex-row sm:items-center sm:justify-between sm:py-0 md:px-5">
				<div className="flex min-w-0 flex-1 items-center gap-2">
					<Link
						to={APP_ROUTES.studio}
						className="inline-flex size-10 shrink-0 items-center justify-center rounded-control text-text-subtle hover:bg-surface-subtle"
						aria-label="Quay lại Studio"
					>
						<ArrowLeft className="size-5" />
					</Link>
					<Input
						value={title}
						onChange={(e) => {
							setTitle(e.target.value);
							setIsDirty(true);
						}}
						aria-label="Tiêu đề bộ đề"
						className="min-w-0 flex-1 border-transparent font-display font-bold hover:border-border-control sm:max-w-[260px] md:max-w-[360px]"
					/>
					<span className="shrink-0 whitespace-nowrap type-caption text-text-muted">
						{isDirty ? (
							'Chưa lưu'
						) : (
							<>
								Đã lưu<span className="hidden lg:inline"> bản nháp</span> · {questions.length} câu
							</>
						)}
					</span>
				</div>
				<div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2">
					<Button variant="secondary" size="sm" onClick={() => setAiOpen((prev) => !prev)}>
						<Sparkles className="size-4" aria-hidden="true" />
						<span className="hidden sm:inline">Trợ lý AI</span>
					</Button>
					{!isDirty && quizId && (
						<Button asChild variant="secondary" size="sm">
							<Link to={APP_ROUTES.questionBank + '?quizId=' + quizId}>Ngân hàng</Link>
						</Button>
					)}
					<Button variant="secondary" size="sm" onClick={handleSave} isLoading={saveDraft.isPending}>
						<Save className="size-4" aria-hidden="true" />
						<span className="hidden sm:inline">Lưu</span>
					</Button>
					<Button variant="primary" size="sm" onClick={() => setPublishOpen(true)}>
						<Rocket className="size-4" aria-hidden="true" />
						<span>Xuất bản</span>
					</Button>
				</div>
			</header>

			{conflictDetected && (
				<div className="border-b border-warning-default/40 bg-warning-container/40 px-4 py-2.5">
					<div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 text-sm text-on-warning-container">
						<span>Bản nháp vừa được cập nhật ở nơi khác. Hãy tải lại bản mới nhất trước khi lưu.</span>
						<Button variant="secondary" size="sm" onClick={() => void refetch()}>
							Tải lại bản mới nhất
						</Button>
					</div>
				</div>
			)}

			<div className="flex min-h-0 flex-1">
				{/* Desktop Question List Rail */}
				<aside className="hidden w-60 shrink-0 flex-col border-r border-border-subtle bg-surface-default p-3 lg:flex">
					<div className="flex items-center justify-between pb-2">
						<span className="text-xs font-semibold text-text-muted">Danh sách câu ({questions.length})</span>
						<Button variant="ghost" size="sm" onClick={addQuestion}>
							<Plus className="size-4" />
						</Button>
					</div>
					<div className="flex-1 space-y-1.5 overflow-y-auto">
						{questions.map((q, idx) => (
							<button
								key={idx}
								type="button"
								onClick={() => setActiveIndex(idx)}
								className={cn(
									'flex w-full items-center gap-2 rounded-control px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer',
									idx === activeIndex
										? 'bg-brand-subtle text-on-brand-subtle font-semibold'
										: 'text-text-subtle hover:bg-surface-subtle',
								)}
							>
								<span className="type-numeric font-bold">{idx + 1}.</span>
								<span className="truncate">{q.text || 'Câu hỏi trống'}</span>
							</button>
						))}
					</div>
				</aside>

				{/* Center Editor */}
				<main className="flex-1 overflow-y-auto p-4 md:p-6">
					<div className="mx-auto max-w-3xl space-y-4">
						{/* Mobile horizontal question strip */}
						<div className="flex items-center gap-2 overflow-x-auto pb-1 lg:hidden">
							{questions.map((_, idx) => (
								<button
									key={idx}
									type="button"
									onClick={() => setActiveIndex(idx)}
									className={cn(
										'flex size-10 shrink-0 items-center justify-center rounded-control border type-numeric text-sm font-semibold cursor-pointer',
										idx === activeIndex
											? 'border-brand-default bg-brand-default text-white'
											: 'border-border-control bg-surface-default text-text-subtle',
									)}
								>
									{idx + 1}
								</button>
							))}
							<Button variant="secondary" size="sm" onClick={addQuestion}>
								<Plus className="size-4" />
							</Button>
						</div>

						{currentQuestion ? (
							<Card className="space-y-4 p-5">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<span className="type-numeric rounded-full bg-brand-subtle px-2.5 py-1 text-xs font-bold text-on-brand-subtle">
										Câu {activeIndex + 1}
									</span>
									<Button
										variant="ghost"
										size="sm"
										onClick={() => {
											setQuestions((prev) => prev.filter((_, i) => i !== activeIndex));
											setActiveIndex(Math.max(0, activeIndex - 1));
											setIsDirty(true);
										}}
									>
										<Trash2 className="size-4 text-danger-foreground" aria-hidden="true" />
										<span>Xóa câu</span>
									</Button>
								</div>

								<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
									<FieldWrapper id="q-type" label="Dạng câu hỏi">
										<Select
											id="q-type"
											value={currentQuestion.questionType}
											onChange={(e) => updateCurrentQuestion({ questionType: e.target.value })}
										>
											<option value="SingleChoice">Một lựa chọn</option>
											<option value="MultipleChoice">Nhiều lựa chọn</option>
											<option value="TrueFalse">Đúng / Sai</option>
											<option value="FillInBlank">Điền đáp án</option>
											<option value="Matching">Ghép nối</option>
											<option value="Ordering">Sắp xếp thứ tự</option>
										</Select>
									</FieldWrapper>
									<FieldWrapper id="q-level" label="Mức độ nhận thức">
										<Select
											id="q-level"
											value={currentQuestion.cognitiveLevel}
											onChange={(e) => updateCurrentQuestion({ cognitiveLevel: e.target.value })}
										>
											<option value="Remember">Nhận biết</option>
											<option value="Understand">Thông hiểu</option>
											<option value="Apply">Vận dụng</option>
											<option value="Analyze">Vận dụng cao</option>
										</Select>
									</FieldWrapper>
								</div>

								<FieldWrapper id="q-text" label="Nội dung câu hỏi" required>
									<Textarea
										id="q-text"
										value={currentQuestion.text}
										onChange={(e) => updateCurrentQuestion({ text: e.target.value })}
										placeholder="Nhập nội dung câu hỏi..."
									/>
								</FieldWrapper>

								<div className="space-y-2">
									<p className="text-sm font-medium text-text-default">Phương án trả lời</p>
									{currentQuestion.answers.map((ans, aIdx) => (
										<div key={aIdx} className="flex items-center gap-2">
											<input
												type="checkbox"
												checked={ans.isCorrect}
												aria-label={`Đánh dấu đáp án ${aIdx + 1} là đúng`}
												onChange={() => {
													const next = currentQuestion.answers.map((item, i) =>
														currentQuestion.questionType === 'SingleChoice'
															? { ...item, isCorrect: i === aIdx }
															: i === aIdx
																? { ...item, isCorrect: !item.isCorrect }
																: item,
													);
													updateCurrentQuestion({ answers: next });
												}}
												className="size-4.5 accent-brand-default"
											/>
											<Input
												value={ans.text}
												onChange={(e) => {
													const next = currentQuestion.answers.map((item, i) =>
														i === aIdx ? { ...item, text: e.target.value } : item,
													);
													updateCurrentQuestion({ answers: next });
												}}
												placeholder={`Phương án ${String.fromCharCode(65 + aIdx)}`}
											/>
										</div>
									))}
									<Button
										variant="ghost"
										size="sm"
										onClick={() =>
											updateCurrentQuestion({
												answers: [...currentQuestion.answers, { text: '', isCorrect: false }],
											})
										}
									>
										<Plus className="size-4" aria-hidden="true" />
										<span>Thêm phương án</span>
									</Button>
								</div>
							</Card>
						) : (
							<Card className="flex flex-col items-center gap-3 p-10 text-center">
								<p className="type-h3 text-text-default">Bộ đề chưa có câu hỏi nào</p>
								<p className="text-sm text-text-subtle">
									Thêm câu thủ công hoặc mở Trợ lý AI để sinh nhanh bộ câu hỏi gợi ý.
								</p>
								<div className="flex flex-wrap justify-center gap-2">
									<Button variant="secondary" onClick={() => setAiOpen(true)}>
										<Sparkles className="size-4" aria-hidden="true" />
										<span>Mở Trợ lý AI</span>
									</Button>
									<Button variant="primary" onClick={addQuestion}>
										<Plus className="size-4" aria-hidden="true" />
										<span>Thêm câu đầu tiên</span>
									</Button>
								</div>
							</Card>
						)}
					</div>
				</main>

				<StudioAiPanel
					open={aiOpen}
					quizId={Number(quizId)}
					draftVersion={version}
					onClose={() => setAiOpen(false)}
					onQuestionsApplied={() => void refetch()}
				/>
			</div>

			{/* Publish Checklist Dialog */}
			<Dialog open={publishOpen} onOpenChange={setPublishOpen}>
				<DialogContent
					title="Xuất bản bộ đề"
					description="Kiểm tra sẵn sàng trước khi công bố bộ đề để giao bài hoặc mở phòng Live."
					footer={
						<>
							<Button variant="secondary" onClick={() => setPublishOpen(false)}>Đóng</Button>
							<Button
								variant="primary"
								isLoading={publishMutation.isPending}
								disabled={validation ? !validation.isValid : false}
								onClick={() => {
									publishMutation.mutate(undefined, {
										onSuccess: () => {
											setPublishOpen(false);
											setPublishedSuccess(true);
											toast.success('Đã gửi yêu cầu xuất bản bộ đề');
										},
										onError: (err) => toast.error(isApiError(err) ? err.message : 'Không thể xuất bản bộ đề.'),
									});
								}}
							>
								Xác nhận xuất bản
							</Button>
						</>
					}
				>
					{validation && !validation.isValid ? (
						<Alert tone="warning" title={`Còn ${validation.errors.length} mục cần hoàn thiện`}>
							<ul className="mt-1 list-disc pl-4 text-xs space-y-1">
								{validation.errors.map((err, i) => (
									<li key={i}>
										Câu {err.questionIndex + 1}: {err.message}
									</li>
								))}
							</ul>
						</Alert>
					) : (
						<Alert tone="success" title="Bộ đề sẵn sàng xuất bản">
							Hiện có {questions.length} câu hỏi hợp lệ.
						</Alert>
					)}
				</DialogContent>
			</Dialog>

			<ConfirmDialog
				open={publishedSuccess}
				onOpenChange={setPublishedSuccess}
				title="Bộ đề đã được xuất bản"
				description="Bạn có thể mở phòng thi Live ngay hoặc quay về trang Studio để giao bài cho lớp."
				confirmLabel="Mở phòng Live"
				cancelLabel="Đóng"
				onConfirm={() => {
					setPublishedSuccess(false);
					window.location.href = APP_ROUTES.quizHost(quizId);
				}}
			/>
		</div>
	);
}
