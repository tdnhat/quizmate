import { useQuery } from '@tanstack/react-query';
import { useSession } from '@/shared/auth/use-session';
import { aiChatApi } from '../api/ai-chat.api';
import { type FormEvent, useState } from 'react';
import { Loader2, RefreshCw, Send, Sparkles, Square } from 'lucide-react';
import type { SaveQuizDraftResponse } from '@/features/quiz-studio';
import { cn } from '@/lib/cn';
import { formatPoints } from '@/lib/format';
import { localize } from '@/lib/language';
import type { DraftVersion } from '@/shared/types/ids';
import { Button } from '@/shared/ui/button';
import { fieldStyles } from '@/shared/ui/control-styles';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Textarea } from '@/shared/ui/textarea';
import { useAiConversation } from '../hooks/use-ai-conversation';
import {
	type AiConversationMode,
	type AiProposalPayload,
	parseProposalJson,
} from '../models/ai-chat.types';
import { AiProposalPreviewCard } from './ai-proposal-preview-card';

export interface AiChatPanelProps {
	mode: AiConversationMode;
	quizId?: number | null;
	topicId?: number | null;
	resultId?: number | null;
	mistakeEntryId?: number | null;
	title?: string | null;
	initialPrompt?: string;
	expectedDraftVersion?: DraftVersion;
	onProposalApplied?: (
		result: SaveQuizDraftResponse,
		proposal: AiProposalPayload,
	) => void | Promise<void>;
	onApplyProposalLocally?: (proposal: AiProposalPayload) => void;
	onReloadDraft?: () => void | Promise<void>;
}

export function AiChatPanel({
	mode,
	quizId,
	topicId,
	resultId,
	mistakeEntryId,
	title,
	initialPrompt,
	expectedDraftVersion,
	onProposalApplied,
	onApplyProposalLocally,
	onReloadDraft,
}: AiChatPanelProps) {
	const isCopilot = mode === 'StudioCopilot';
	const [input, setInput] = useState(initialPrompt ?? '');
	const [sourceText, setSourceText] = useState('');
	const proposalLabel = localize('Generate question suggestions', 'Tạo đề xuất câu hỏi');
	const [questionCount, setQuestionCount] = useState(5);
	const [includeExplanations, setIncludeExplanations] = useState(true);
	const [busyMessageId, setBusyMessageId] = useState<number | null>(null);
	const sourceProposal = isCopilot && !!sourceText.trim();

	const chat = useAiConversation({
		mode,
		quizId,
		topicId,
		resultId,
		mistakeEntryId,
		title,
	});

	const isComposerBlocked =
		chat.errorStatus === 403 || chat.errorStatus === 404 || chat.errorStatus === 429;

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault();
		const trimmed = input.trim() || (sourceProposal ? proposalLabel : '');
		if (!trimmed || chat.isStreaming || chat.isLoadingHistory || editing || isComposerBlocked)
			return;

		setInput('');
		await chat.sendMessage({
			content: trimmed,
			sourceText: sourceText.trim() || null,
			requestProposal: isCopilot,
			questionCount: isCopilot ? questionCount : null,
			includeExplanations: isCopilot ? includeExplanations : true,
		});
		if (!isCopilot) void history.refetch();
	};

	const handleApply = async (messageId: number, proposal: AiProposalPayload) => {
		setBusyMessageId(messageId);
		try {
			if (!quizId && onApplyProposalLocally) {
				onApplyProposalLocally(proposal);
				chat.markLocalProposalApplied(messageId);
				return;
			}

			const result = await chat.applyProposal(messageId, {
				quizId: quizId ?? undefined,
				expectedDraftVersion,
			});
			if (result && onProposalApplied) {
				await onProposalApplied(result, proposal);
			}
		} finally {
			setBusyMessageId(null);
		}
	};

	const handleDismiss = async (messageId: number) => {
		setBusyMessageId(messageId);
		try {
			await chat.dismissProposal(messageId);
		} finally {
			setBusyMessageId(null);
		}
	};

	const [historyOpen, setHistoryOpen] = useState(false);
	const [editing, setEditing] = useState<'rename' | 'archive' | null>(null);
	const [saving, setSaving] = useState(false);
	const [failed, setFailed] = useState(false);
	const { user } = useSession();
	const history = useQuery({
		queryKey: ['study-tutor-history', user?.id],
		enabled: !isCopilot && !!user,
		queryFn: () =>
			aiChatApi.list({ mode: 'StudyTutor', includeArchived: false, page: 1, pageSize: 50 }),
	});
	const threads =
		history.data?.items.filter((t) => t.mode === 'StudyTutor' && !t.isArchived) ?? [];
	const active = threads.find((t) => t.id === chat.conversationId);
	const locked = chat.isLoadingHistory || chat.isStreaming || saving;
	const updateThread = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const id = chat.conversationId;
		if (!id || locked) return;
		const name = String(new FormData(event.currentTarget).get('name') ?? '').trim();
		if (editing === 'rename' && !name) return;
		setSaving(true);
		setFailed(false);
		try {
			if (editing === 'archive') {
				await aiChatApi.archive(id);
				setInput('');
				chat.startNewConversation();
			} else await aiChatApi.rename(id, name);
			setEditing(null);
			await history.refetch();
		} catch {
			setFailed(true);
		} finally {
			setSaving(false);
		}
	};
	const panel = (
		<div
			className={
				isCopilot
					? 'flex min-h-0 flex-col gap-3'
					: 'flex min-w-0 h-dvh flex-col bg-background-default'
			}
		>
			{!isCopilot ? (
				<>
					<header className="flex items-center gap-2 border-b bg-surface py-3 pl-3 pr-14">
						<Button
							size="sm"
							variant="outline"
							className="md:hidden"
							disabled={!!editing}
							onClick={() => setHistoryOpen(!historyOpen)}
							aria-expanded={historyOpen}
						>
							{localize('History', 'Lịch sử')}
						</Button>
						<Sparkles className="size-5 text-brand-strong max-sm:hidden" />
						<div className="min-w-0 flex-1">
							<strong className="block truncate">
								{localize('AI Tutor', 'Gia sư AI')}
							</strong>
							<p className="truncate type-caption text-brand-strong">
								{active?.title ?? title}
							</p>
						</div>
						{chat.conversationId &&
							!editing &&
							(['rename', 'archive'] as const).map((action) => (
								<Button
									size="sm"
									key={action}
									variant="outline"
									disabled={locked}
									onClick={() => {
										setFailed(false);
										setHistoryOpen(false);
										setEditing(action);
									}}
								>
									{action === 'rename'
										? localize('Rename', 'Đổi tên')
										: localize('Archive', 'Lưu trữ')}
								</Button>
							))}
					</header>
					{editing && (
						<form
							onSubmit={updateThread}
							className="flex flex-wrap items-center gap-2 border-b bg-surface p-3"
						>
							{editing === 'rename' ? (
								<Input
									name="name"
									required
									defaultValue={active?.title ?? title ?? ''}
									aria-label={localize('Title', 'Tên cuộc trò chuyện')}
								/>
							) : (
								localize(
									'Archive this conversation?',
									'Lưu trữ cuộc trò chuyện này?',
								)
							)}
							<Button type="submit" disabled={locked}>
								{localize('Confirm', 'Xác nhận')}
							</Button>
							<Button
								variant="outline"
								type="button"
								disabled={saving}
								onClick={() => setEditing(null)}
							>
								{localize('Cancel', 'Hủy')}
							</Button>
							{failed && (
								<p role="alert">
									{localize('Try again', 'Không thể cập nhật. Hãy thử lại.')}
								</p>
							)}
						</form>
					)}
				</>
			) : (
				<div className={chat.messages.length ? 'flex items-center justify-end' : 'hidden'}>
					<div className="sr-only">
						<Sparkles aria-hidden="true" className="h-4 w-4 text-brand-default" />
						<span>
							{isCopilot
								? localize(
										'Discuss your lesson, paste notes, and review proposed questions before applying.',
										'Trao đổi về bài học, dán nội dung nguồn và duyệt câu hỏi đề xuất trước khi áp dụng.',
									)
								: localize(
										'Ask step-by-step questions about this topic or mistake.',
										'Đặt câu hỏi để được hướng dẫn từng bước về chủ đề hoặc câu làm sai.',
									)}
						</span>
					</div>
					{chat.messages.length > 0 ? (
						<Button
							type="button"
							variant="secondary"
							size="sm"
							onClick={chat.startNewConversation}
						>
							<RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
							{localize('New chat', 'Cuộc trò chuyện mới')}
						</Button>
					) : null}
				</div>
			)}
			<div
				className={
					isCopilot
						? chat.messages.length || chat.streamingText || chat.isLoadingHistory
							? 'max-h-[42dvh] space-y-3 overflow-y-auto pr-1'
							: 'hidden'
						: 'min-h-0 flex-1 space-y-5 overflow-y-auto p-4 md:py-7 md:px-[8%]'
				}
			>
				{chat.isLoadingHistory ? (
					<div className="flex items-center gap-2 text-sm text-text-secondary">
						<Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
						{localize('Loading conversation...', 'Đang tải cuộc trò chuyện...')}
					</div>
				) : chat.messages.length === 0 && !chat.streamingText ? (
					<div className="rounded-lg border border-dashed border-border-default p-4 text-sm text-text-secondary">
						{isCopilot
							? localize(
									'Example: "Create 5 Understand-level questions about Newton\'s laws with explanations."',
									'Ví dụ: "Tạo 5 câu mức Hiểu về các định luật Newton kèm giải thích."',
								)
							: localize(
									'Example: "Why is my previous answer wrong? Walk me through step by step."',
									'Ví dụ: "Vì sao đáp án trước của em sai? Giải thích từng bước giúp em."',
								)}
					</div>
				) : null}

				{chat.messages.map((message) => {
					const isUser = message.role === 'User';
					const proposal = parseProposalJson(message.proposalJson);
					return (
						<div
							key={message.id}
							className={isUser ? 'flex justify-end' : 'flex flex-col items-start'}
						>
							<div
								className={
									!isCopilot
										? (isUser
												? 'rounded-container rounded-tr-sm bg-brand-strong text-white'
												: 'rounded-container rounded-tl-sm bg-surface border') +
											' max-w-[85%] px-5 py-4 whitespace-pre-wrap wrap-anywhere'
										: isUser
											? 'max-w-[85%] rounded-lg bg-brand-default px-3 py-2 text-sm text-white whitespace-pre-wrap'
											: 'max-w-[95%] rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-sm text-text-primary whitespace-pre-wrap'
								}
							>
								{message.content}
							</div>
							{proposal ? (
								<div className="w-full max-w-[95%]">
									<AiProposalPreviewCard
										proposal={proposal}
										status={message.proposalStatus}
										busy={busyMessageId === message.id}
										onApply={() => handleApply(message.id, proposal)}
										onDismiss={() => handleDismiss(message.id)}
									/>
								</div>
							) : null}
						</div>
					);
				})}

				{chat.streamingText ? (
					<div className="flex flex-col items-start">
						<div className="max-w-[95%] rounded-lg border border-border-subtle bg-surface-subtle px-3 py-2 text-sm text-text-primary whitespace-pre-wrap">
							{chat.streamingText}
						</div>
					</div>
				) : null}
			</div>

			{chat.conflictMessage ? (
				<div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-attention-default/30 bg-warning-subtle px-3 py-2 text-sm text-warning-foreground">
					<span>{chat.conflictMessage}</span>
					{onReloadDraft ? (
						<Button type="button" size="sm" variant="outline" onClick={onReloadDraft}>
							{localize('Reload draft', 'Tải lại nháp')}
						</Button>
					) : null}
				</div>
			) : null}

			{chat.error ? (
				<div
					role="alert"
					className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-danger/30 bg-danger-subtle px-3 py-2 text-sm text-danger-foreground"
				>
					<span>{chat.error}</span>
					{chat.canRetry ? (
						<Button
							type="button"
							size="sm"
							variant="outline"
							disabled={chat.isStreaming}
							onClick={() => void chat.retryLastMessage()}
						>
							<RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
							{localize('Retry', 'Thử lại')}
						</Button>
					) : null}
				</div>
			) : null}

			<form
				onSubmit={handleSubmit}
				className={
					isCopilot
						? 'flex flex-col gap-3'
						: 'space-y-2 border-t bg-surface p-4 md:px-[8%]'
				}
			>
				{!isCopilot && (
					<div className="flex gap-2 overflow-x-auto pb-1">
						{[
							localize('Similar example', 'Ví dụ tương tự'),
							localize('Quick tip', 'Mẹo ghi nhớ'),
						].map((hint, i) => (
							<Button
								key={hint}
								size="sm"
								variant="secondary"
								type="button"
								disabled={isComposerBlocked}
								className="shrink-0 rounded-full"
								onClick={() =>
									setInput(
										i
											? localize(
													'How can I remember this?',
													'Có mẹo nào để ghi nhớ phần này không?',
												)
											: localize(
													'Show a similar example.',
													'Cho mình một ví dụ tương tự.',
												),
									)
								}
							>
								{hint}
							</Button>
						))}
					</div>
				)}
				{isCopilot ? (
					<div className="space-y-3">
						<div className="space-y-1.5">
							<div className="flex items-center justify-between gap-2">
								<Label
									htmlFor="ai-source-text"
									className="text-xs font-semibold text-text-default"
								>
									{localize(
										'Source text (SourceText)',
										'Văn bản nguồn (SourceText)',
									)}
								</Label>
								<span className="font-mono text-[11px] tabular-nums text-text-muted">
									{formatPoints(sourceText.length)} / {formatPoints(12000)}
								</span>
							</div>
							<Textarea
								id="ai-source-text"
								aria-label="SourceText"
								value={sourceText}
								onChange={(event) => setSourceText(event.target.value)}
								placeholder={localize(
									'Paste lesson text, outline, or reading passage (max 12,000 chars)...',
									'Dán nội dung bài học, đề cương hoặc đoạn văn tham khảo (tối đa 12.000 ký tự)...',
								)}
								maxLength={12000}
								rows={5}
								className="text-sm"
							/>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-1">
								<Label
									htmlFor="ai-question-count"
									className="text-xs font-medium text-text-default"
								>
									{localize('Count (1–20)', 'Số câu (1–20)')}
								</Label>
								<Input
									id="ai-question-count"
									type="number"
									min={1}
									max={20}
									value={questionCount}
									onChange={(event) => {
										const val = Number(event.target.value);
										if (Number.isFinite(val)) {
											setQuestionCount(Math.min(20, Math.max(1, val)));
										}
									}}
									className="h-9 text-sm"
								/>
							</div>
							<div className="space-y-1">
								<Label
									htmlFor="ai-include-explanations"
									className="text-xs font-medium text-text-default"
								>
									{localize('Include explanations', 'Kèm lời giải')}
								</Label>
								<select
									id="ai-include-explanations"
									value={includeExplanations ? 'yes' : 'no'}
									onChange={(event) =>
										setIncludeExplanations(event.target.value === 'yes')
									}
									className={cn(fieldStyles, 'h-9 px-2.5 py-1.5')}
								>
									<option value="yes">{localize('Yes', 'Có')}</option>
									<option value="no">{localize('No', 'Không')}</option>
								</select>
							</div>
						</div>
					</div>
				) : null}

				<div className={isCopilot ? 'grid gap-3' : 'flex items-end gap-2'}>
					<Textarea
						value={input}
						disabled={isComposerBlocked}
						onChange={(event) => setInput(event.target.value)}
						placeholder={
							isCopilot
								? localize(
										'Ask AI Copilot (e.g. Create 5 Apply questions on algebraic identities)...',
										'Yêu cầu cho AI Copilot (VD: Sinh 5 câu Apply về hằng đẳng thức)...',
									)
								: localize('Ask your tutor...', 'Nhắn cho gia sư AI...')
						}
						rows={2}
						className="flex-1"
					/>
					{chat.isStreaming ? (
						<Button type="button" variant="outline" onClick={chat.stopStreaming}>
							<Square aria-hidden="true" className="h-4 w-4" />
							{localize('Stop', 'Dừng')}
						</Button>
					) : (
						<Button
							type="submit"
							disabled={
								(!input.trim() && !sourceProposal) ||
								chat.isLoadingHistory ||
								isComposerBlocked ||
								!!editing
							}
						>
							<Send aria-hidden="true" className="h-4 w-4" />
							{isCopilot ? (
								<>
									<span className="hidden lg:inline">
										{localize(
											'Send & Generate suggestions',
											'Gửi & Tạo đề xuất câu hỏi',
										)}
									</span>
									<span className="lg:hidden">{proposalLabel}</span>
								</>
							) : (
								localize('Send', 'Gửi')
							)}
						</Button>
					)}
				</div>
			</form>
		</div>
	);

	if (isCopilot) return panel;
	return (
		<div className="grid h-dvh md:grid-cols-[220px_minmax(0,1fr)] lg:grid-cols-[288px_minmax(0,1fr)]">
			<aside
				className={
					(historyOpen
						? 'max-md:absolute max-md:inset-x-0 max-md:top-16 max-md:bottom-0 max-md:z-10'
						: 'max-md:hidden') + ' space-y-3 overflow-auto border-r bg-surface p-4'
				}
			>
				<div className="flex items-center justify-between gap-2">
					<strong>{localize('Chat history', 'Lịch sử AI')}</strong>
					<Button
						disabled={locked || !!editing}
						size="sm"
						onClick={() => {
							chat.startNewConversation();
							setInput('');
							setHistoryOpen(false);
						}}
					>
						{localize('+ New', '+ Mới')}
					</Button>
				</div>
				{history.isError ? (
					<Button onClick={() => void history.refetch()}>
						{localize('Retry', 'Tải lại')}
					</Button>
				) : history.isPending ? (
					<Loader2 className="animate-spin" />
				) : !threads.length ? (
					<p className="type-small">
						{localize('No previous chats', 'Chưa có cuộc trò chuyện')}
					</p>
				) : (
					threads.map((t) => (
						<button
							key={t.id}
							aria-current={chat.conversationId === t.id}
							className="block w-full rounded-control p-3 text-left type-small font-semibold wrap-anywhere hover:bg-surface-subtle aria-current:bg-brand-subtle aria-current:text-brand-strong"
							disabled={locked || !!editing}
							onClick={() => {
								setHistoryOpen(false);
								setInput('');
								void chat.loadExisting(t.id);
							}}
						>
							{t.title || localize('Untitled', 'Chưa đặt tên')}
						</button>
					))
				)}
			</aside>
			{panel}
		</div>
	);
}
