import { type FormEvent, useState } from 'react';
import { Loader2, RefreshCw, Send, Sparkles, Square } from 'lucide-react';
import type { SaveQuizDraftResponse } from '@/features/quiz-studio/models/response/quiz-draft.response';
import { localize } from '@/lib/language';
import type { DraftVersion } from '@/shared/types/ids';
import { Button } from '@/shared/ui/button';
import { Checkbox } from '@/shared/ui/checkbox';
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
	expectedDraftVersion?: DraftVersion;
	onProposalApplied?: (result: SaveQuizDraftResponse, proposal: AiProposalPayload) => void | Promise<void>;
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
	expectedDraftVersion,
	onProposalApplied,
	onApplyProposalLocally,
	onReloadDraft,
}: AiChatPanelProps) {
	const isCopilot = mode === 'StudioCopilot';
	const [input, setInput] = useState('');
	const [sourceText, setSourceText] = useState('');
	const [showSource, setShowSource] = useState(false);
	const [requestProposal, setRequestProposal] = useState(isCopilot);
	const [questionCount, setQuestionCount] = useState(5);
	const [busyMessageId, setBusyMessageId] = useState<number | null>(null);

	const chat = useAiConversation({
		mode,
		quizId,
		topicId,
		resultId,
		mistakeEntryId,
		title,
	});

	const handleSubmit = async (event: FormEvent) => {
		event.preventDefault();
		const trimmed = input.trim();
		if (!trimmed || chat.isStreaming) return;

		setInput('');
		await chat.sendMessage({
			content: trimmed,
			sourceText: sourceText.trim() || null,
			requestProposal: isCopilot && requestProposal,
			questionCount: isCopilot && requestProposal ? questionCount : null,
			includeExplanations: true,
		});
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

	return (
		<div className="flex h-[70vh] min-h-[420px] flex-col gap-3">
			<div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2">
				<div className="flex items-center gap-2 text-sm text-text-secondary">
					<Sparkles aria-hidden="true" className="h-4 w-4 text-brand-primary" />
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

			<div className="flex-1 space-y-3 overflow-y-auto pr-1">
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
									isUser
										? 'max-w-[85%] rounded-lg bg-brand-primary px-3 py-2 text-sm text-white whitespace-pre-wrap'
										: 'max-w-[95%] rounded-lg border border-border-subtle bg-surface-secondary px-3 py-2 text-sm text-text-primary whitespace-pre-wrap'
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
						<div className="max-w-[95%] rounded-lg border border-border-subtle bg-surface-secondary px-3 py-2 text-sm text-text-primary whitespace-pre-wrap">
							{chat.streamingText}
						</div>
					</div>
				) : null}
			</div>

			{chat.conflictMessage ? (
				<div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-warning-300 bg-warning-50 px-3 py-2 text-sm text-warning-800">
					<span>{chat.conflictMessage}</span>
					{onReloadDraft ? (
						<Button type="button" size="sm" variant="outline" onClick={onReloadDraft}>
							{localize('Reload draft', 'Tải lại nháp')}
						</Button>
					) : null}
				</div>
			) : null}

			{chat.error ? (
				<div className="rounded-md border border-danger-300 bg-danger-50 px-3 py-2 text-sm text-danger-800">
					{chat.error}
				</div>
			) : null}

			<form onSubmit={handleSubmit} className="space-y-2 border-t border-border-subtle pt-2">
				{isCopilot ? (
					<div className="flex flex-wrap items-center justify-between gap-2 text-xs">
						<div className="flex items-center gap-3">
							<label className="flex items-center gap-1.5 font-medium text-text-primary">
								<Checkbox
									checked={requestProposal}
									onCheckedChange={(checked) => setRequestProposal(checked === true)}
								/>
								{localize('Return question proposal', 'Xuất thẻ câu hỏi đề xuất')}
							</label>
							{requestProposal ? (
								<div className="flex items-center gap-1.5">
									<Label htmlFor="ai-question-count" className="text-xs">
										{localize('Count', 'Số câu')}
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
										className="h-7 w-16 text-xs"
									/>
								</div>
							) : null}
						</div>
						<Button
							type="button"
							variant="secondary"
							size="sm"
							onClick={() => setShowSource((prev) => !prev)}
						>
							{showSource
								? localize('Hide source text', 'Ẩn tài liệu nguồn')
								: localize('Add source text', 'Thêm tài liệu nguồn')}
						</Button>
					</div>
				) : null}

				{isCopilot && showSource ? (
					<Textarea
						value={sourceText}
						onChange={(event) => setSourceText(event.target.value)}
						placeholder={localize(
							'Paste lesson text, outline, or reading passage (max 12,000 chars)...',
							'Dán nội dung bài học, đề cương hoặc đoạn văn tham khảo (tối đa 12.000 ký tự)...',
						)}
						maxLength={12000}
						rows={3}
						className="text-xs"
					/>
				) : null}

				<div className="flex items-end gap-2">
					<Textarea
						value={input}
						onChange={(event) => setInput(event.target.value)}
						placeholder={
							isCopilot
								? localize('Ask Studio Copilot...', 'Nhắn cho Studio Copilot...')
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
						<Button type="submit" disabled={!input.trim()}>
							<Send aria-hidden="true" className="h-4 w-4" />
							{localize('Send', 'Gửi')}
						</Button>
					)}
				</div>
			</form>
		</div>
	);
}
