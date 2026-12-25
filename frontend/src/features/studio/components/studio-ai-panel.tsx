import * as React from 'react';
import { Check, Maximize2, Minimize2, Paperclip, Send, Sparkles, X } from 'lucide-react';
import toast from 'react-hot-toast';
import {
	streamAiMessage,
	useCreateAiConversationMutation,
} from '@/features/learning/learning.api';
import { useBreakpoint } from '@/shared/hooks/use-breakpoint';
import { cn } from '@/shared/lib/cn';
import { Alert, Button, Card, IconButton, Input, Textarea } from '@/shared/ui';
import { useApplyAiProposalMutation } from '../studio.api';

interface ProposedQuestionItem {
	text: string;
	questionType: string;
	cognitiveLevel: string;
	points: number;
	explanation?: string | null;
	answers: Array<{ text: string; isCorrect: boolean }>;
}

export interface StudioAiPanelProps {
	open: boolean;
	quizId: number;
	draftVersion?: number;
	onClose: () => void;
	onQuestionsApplied: () => void;
}

const MAX_SOURCE_CHARS = 12_000;
const QUICK_CHIPS = [
	'Sinh 5 câu trắc nghiệm mức Nhận biết & Thông hiểu',
	'Bổ sung 3 câu Vận dụng cao kèm lời giải',
	'Tạo câu hỏi tránh trùng với câu đã có trong đề',
];

/**
 * 08.04–08.06: Unified responsive `Trợ lý AI` panel:
 * - Desktop: 460px side panel (expandable to 680px)
 * - Tablet: right slide-over drawer
 * - Mobile: Bottom Sheet (max-h-[82dvh]) with drag handle
 */
export function StudioAiPanel({
	open,
	quizId,
	draftVersion,
	onClose,
	onQuestionsApplied,
}: StudioAiPanelProps) {
	const breakpoint = useBreakpoint();
	const [expanded, setExpanded] = React.useState(false);
	const [conversationId, setConversationId] = React.useState<number | null>(null);
	const [prompt, setPrompt] = React.useState('');
	const [sourceText, setSourceText] = React.useState('');
	const [showSource, setShowSource] = React.useState(false);
	const [isStreaming, setIsStreaming] = React.useState(false);
	const [toolActivities, setToolActivities] = React.useState<Array<{ name: string; status: string }>>([]);
	const [summaryText, setSummaryText] = React.useState('');
	const [proposedQuestions, setProposedQuestions] = React.useState<ProposedQuestionItem[]>([]);
	const [lastMessageId, setLastMessageId] = React.useState<number | null>(null);
	const [appliedIndices, setAppliedIndices] = React.useState<number[]>([]);
	const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

	const createConv = useCreateAiConversationMutation();
	const applyMutation = useApplyAiProposalMutation();

	if (!open) return null;

	const handleGenerate = async (preset?: string) => {
		const content = (preset ?? prompt).trim();
		if (!content || isStreaming) return;
		if (sourceText.length > MAX_SOURCE_CHARS) {
			setErrorMsg('Tài liệu đính kèm vượt quá giới hạn 12.000 ký tự.');
			return;
		}
		setErrorMsg(null);
		setPrompt('');
		setToolActivities([]);
		setSummaryText('');
		setProposedQuestions([]);
		setAppliedIndices([]);

		try {
			let convId = conversationId;
			if (!convId) {
				const created = await createConv.mutateAsync({
					mode: 'StudioCopilot',
					title: content.slice(0, 60),
					quizId,
				});
				convId = created.id;
				setConversationId(convId);
			}

			setIsStreaming(true);
			await streamAiMessage(
				convId,
				{
					content,
					sourceText: sourceText.trim() || undefined,
					requestProposal: true,
					questionCount: 5,
				},
				(event) => {
					if (event.type === 'toolcall' && event.toolName) {
						const label =
							event.toolName === 'inspect_quiz_draft'
								? 'Đọc câu hiện có để tránh trùng'
								: 'Sinh câu hỏi đề xuất';
						setToolActivities((prev) => {
							const without = prev.filter((item) => item.name !== label);
							return [...without, { name: label, status: event.toolStatus ?? 'completed' }];
						});
					} else if (event.type === 'delta' && event.delta) {
						setSummaryText((prev) => prev + event.delta);
					} else if (event.type === 'proposal' && event.proposal) {
						const payload = event.proposal as { questions?: ProposedQuestionItem[] };
						setProposedQuestions(payload.questions ?? []);
						const evtWithId = event as { assistantMessageId?: number };
						if (evtWithId.assistantMessageId) setLastMessageId(evtWithId.assistantMessageId);
					} else if (event.type === 'error') {
						setErrorMsg(event.errorMessage ?? 'Trợ lý AI chưa thể tạo câu hỏi lúc này.');
					}
				},
			);
		} catch (err) {
			setErrorMsg(err instanceof Error ? err.message : 'Không thể kết nối Trợ lý AI.');
		} finally {
			setIsStreaming(false);
		}
	};

	const handleApply = (indices?: number[]) => {
		if (!conversationId || !lastMessageId) return;
		applyMutation.mutate(
			{
				conversationId,
				messageId: lastMessageId,
				quizId,
				expectedDraftVersion: draftVersion,
				questionIndices: indices,
			},
			{
				onSuccess: () => {
					if (indices) {
						setAppliedIndices((prev) => [...new Set([...prev, ...indices])]);
						toast.success(`Đã áp dụng ${indices.length} câu hỏi vào đề`);
					} else {
						setAppliedIndices(proposedQuestions.map((_, i) => i));
						toast.success('Đã áp dụng tất cả câu hỏi vào đề');
					}
					onQuestionsApplied();
				},
				onError: () => toast.error('Không thể áp dụng đề xuất. Hãy tải lại bản nháp mới nhất.'),
			},
		);
	};

	const innerContent = (
		<div className="flex h-full flex-col bg-surface-default">
			{breakpoint === 'mobile' && (
				<div className="flex justify-center pt-2 pb-1" aria-hidden="true">
					<span className="h-1.5 w-10 rounded-full bg-border-control" />
				</div>
			)}

			<div className="flex items-center justify-between gap-2 border-b border-border-subtle px-4 py-3">
				<div className="flex items-center gap-2 min-w-0">
					<Sparkles className="size-4 shrink-0 text-brand-strong" aria-hidden="true" />
					<h2 className="font-display text-sm font-bold text-text-default truncate">Trợ lý AI</h2>
				</div>
				<div className="flex items-center gap-1">
					{breakpoint === 'desktop' && (
						<IconButton
							label={expanded ? 'Thu gọn bảng Trợ lý AI' : 'Mở rộng bảng Trợ lý AI'}
							onClick={() => setExpanded((prev) => !prev)}
						>
							{expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
						</IconButton>
					)}
					<IconButton label="Đóng Trợ lý AI" onClick={onClose}>
						<X className="size-4" />
					</IconButton>
				</div>
			</div>

			<div className="flex-1 space-y-3 overflow-y-auto p-4">
				{errorMsg && <Alert tone="danger">{errorMsg}</Alert>}

				{toolActivities.length > 0 && (
					<Card variant="subtle" className="space-y-1.5 p-3">
						{toolActivities.map((act) => (
							<div key={act.name} className="flex items-center gap-2 text-xs font-medium text-text-subtle">
								<Check className="size-3.5 text-brand-strong" aria-hidden="true" />
								<span>{act.name}</span>
							</div>
						))}
					</Card>
				)}

				{summaryText && (
					<p className="rounded-control border border-border-subtle bg-surface-subtle/70 p-3 text-sm text-text-default">
						{summaryText}
					</p>
				)}

				{proposedQuestions.length > 0 && (
					<div className="space-y-3">
						<div className="flex items-center justify-between gap-2">
							<p className="text-xs font-semibold text-text-default">
								Câu hỏi đề xuất ({proposedQuestions.length})
							</p>
							<Button
								variant="primary"
								size="sm"
								onClick={() => handleApply(undefined)}
								isLoading={applyMutation.isPending}
							>
								Áp dụng tất cả
							</Button>
						</div>
						{proposedQuestions.map((q, idx) => {
							const applied = appliedIndices.includes(idx);
							return (
								<Card key={idx} className="space-y-2 p-3.5">
									<p className="text-sm font-medium text-text-default">{q.text}</p>
									<div className="flex flex-wrap items-center justify-between gap-2 pt-1">
										<span className="type-caption text-text-muted">{q.points} điểm</span>
										<Button
											variant={applied ? 'ghost' : 'secondary'}
											size="sm"
											disabled={applied}
											onClick={() => handleApply([idx])}
										>
											{applied ? 'Đã áp dụng' : 'Áp dụng'}
										</Button>
									</div>
								</Card>
							);
						})}
					</div>
				)}

				{!summaryText && proposedQuestions.length === 0 && !isStreaming && (
					<div className="space-y-2 pt-2">
						<p className="type-caption text-text-muted">Gợi ý nhanh</p>
						<div className="flex flex-wrap gap-2">
							{QUICK_CHIPS.map((chip) => (
								<button
									key={chip}
									type="button"
									onClick={() => void handleGenerate(chip)}
									className="rounded-full border border-border-control bg-surface-default px-3 py-1.5 text-xs font-medium text-text-subtle hover:border-brand-default hover:text-brand-strong cursor-pointer"
								>
									{chip}
								</button>
							))}
						</div>
					</div>
				)}
			</div>

			<div className="space-y-2 border-t border-border-subtle p-3">
				{showSource && (
					<div className="space-y-1">
						<div className="flex items-center justify-between text-[11px] text-text-muted">
							<span>Tài liệu đính kèm</span>
							<span className="type-numeric">{sourceText.length} / 12.000</span>
						</div>
						<Textarea
							value={sourceText}
							onChange={(e) => setSourceText(e.target.value)}
							placeholder="Dán đoạn văn bản hoặc đề cương bài học..."
							className="min-h-[80px]"
						/>
					</div>
				)}
				<form
					onSubmit={(e) => {
						e.preventDefault();
						void handleGenerate();
					}}
					className="flex items-center gap-2"
				>
					<IconButton
						label="Đính kèm tài liệu"
						variant={showSource ? 'secondary' : 'ghost'}
						onClick={() => setShowSource((prev) => !prev)}
					>
						<Paperclip className="size-4" />
					</IconButton>
					<Input
						value={prompt}
						onChange={(e) => setPrompt(e.target.value)}
						placeholder="Yêu cầu Trợ lý AI sinh câu hỏi..."
						disabled={isStreaming}
					/>
					<Button type="submit" variant="primary" isLoading={isStreaming} disabled={!prompt.trim()}>
						<Send className="size-4" aria-hidden="true" />
					</Button>
				</form>
			</div>
		</div>
	);

	if (breakpoint === 'mobile') {
		return (
			<div className="fixed inset-0 z-50 flex flex-col justify-end">
				<div className="scrim-overlay fixed inset-0" onClick={onClose} aria-hidden="true" />
				<div className="relative z-10 h-[82dvh] w-full overflow-hidden rounded-t-xl border-t border-border-subtle shadow-overlay">
					{innerContent}
				</div>
			</div>
		);
	}

	if (breakpoint === 'tablet') {
		return (
			<div className="fixed inset-0 z-50 flex justify-end">
				<div className="scrim-overlay fixed inset-0" onClick={onClose} aria-hidden="true" />
				<div className="relative z-10 h-full w-[420px] max-w-[90vw] border-l border-border-subtle shadow-overlay">
					{innerContent}
				</div>
			</div>
		);
	}

	return (
		<aside
			className={cn(
				'shrink-0 border-l border-border-subtle bg-surface-default transition-all',
				expanded ? 'w-[680px]' : 'w-[460px]',
			)}
		>
			{innerContent}
		</aside>
	);
}
