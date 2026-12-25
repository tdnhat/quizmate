import * as React from 'react';
import { ArrowLeft, MessageSquarePlus, Send, Sparkles } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '@/config/routes';
import { cn } from '@/shared/lib/cn';
import { PromptChip, Alert, Button, Input } from '@/shared/ui';
import {
	streamAiMessage,
	useAiConversationDetailQuery,
	useAiConversationsQuery,
	useCreateAiConversationMutation,
} from './learning.api';

const QUICK_PROMPTS = [
	'Giải thích lại từng bước dễ hiểu hơn',
	'Cho tôi một ví dụ tương tự để tự luyện',
	'Tôi thường nhầm ở bước nào trong dạng bài này?',
];

/**
 * 03.10–03.12: Focused private AI Tutor workspace (`Gia sư AI`).
 * Displays friendly Vietnamese context pills and hides internal IDs / guard keys.
 */
export default function AiTutorPage() {
	const [searchParams] = useSearchParams();
	const resultIdParam = searchParams.get('resultId');
	const mistakeIdParam = searchParams.get('mistakeEntryId');

	const contextLabel = mistakeIdParam
		? 'Ngữ cảnh: Ôn tập câu sai'
		: resultIdParam
			? 'Ngữ cảnh: Xem lại bài làm'
			: 'Ngữ cảnh: Học tập tự do';

	const [activeId, setActiveId] = React.useState<number | null>(null);
	const [input, setInput] = React.useState('');
	const [streamingText, setStreamingText] = React.useState('');
	const [isStreaming, setIsStreaming] = React.useState(false);
	const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

	const { data: conversations } = useAiConversationsQuery('StudyTutor');
	const { data: detail, refetch: refetchDetail } = useAiConversationDetailQuery(activeId);
	const createMutation = useCreateAiConversationMutation();

	React.useEffect(() => {
		if (!activeId && conversations?.items[0]) {
			setActiveId(conversations.items[0].id);
		}
	}, [activeId, conversations]);

	const handleSend = async (promptText?: string) => {
		const content = (promptText ?? input).trim();
		if (!content || isStreaming) return;
		setErrorMsg(null);
		setInput('');

		try {
			let targetConversationId = activeId;
			if (!targetConversationId) {
				const created = await createMutation.mutateAsync({
					mode: 'StudyTutor',
					title: content.slice(0, 60),
					resultId: resultIdParam ? Number(resultIdParam) : undefined,
					mistakeEntryId: mistakeIdParam ? Number(mistakeIdParam) : undefined,
				});
				targetConversationId = created.id;
				setActiveId(created.id);
			}

			setIsStreaming(true);
			setStreamingText('');
			await streamAiMessage(targetConversationId, { content }, (event) => {
				if (event.type === 'delta' && event.delta) {
					setStreamingText((prev) => prev + event.delta);
				} else if (event.type === 'error') {
					setErrorMsg(event.errorMessage ?? 'Gia sư AI chưa thể phản hồi lúc này.');
				}
			});
			await refetchDetail();
		} catch (err) {
			setErrorMsg(err instanceof Error ? err.message : 'Không thể gửi câu hỏi tới Gia sư AI.');
		} finally {
			setIsStreaming(false);
			setStreamingText('');
		}
	};

	const handleNewChat = () => {
		setActiveId(null);
		setStreamingText('');
		setErrorMsg(null);
	};

	return (
		<div className="flex h-dvh flex-col">
			{/* Focused Header */}
			<header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border-subtle bg-surface-default px-4 md:h-16 md:px-6">
				<div className="flex items-center gap-3 min-w-0">
					<Link
						to={APP_ROUTES.learning}
						className="inline-flex size-10 shrink-0 items-center justify-center rounded-control text-text-subtle hover:bg-surface-subtle"
						aria-label="Quay lại Kỹ năng & Câu sai"
					>
						<ArrowLeft className="size-5" />
					</Link>
					<div className="min-w-0">
						<div className="flex items-center gap-2">
							<Sparkles className="size-4 shrink-0 text-brand-strong" aria-hidden="true" />
							<h1 className="truncate font-display text-sm font-bold text-text-default md:text-base">
								Gia sư AI
							</h1>
						</div>
						<p className="truncate text-[11px] font-medium text-brand-strong">
							{contextLabel} · Cuộc trò chuyện riêng tư
						</p>
					</div>
				</div>
				<Button variant="secondary" size="sm" onClick={handleNewChat}>
					<MessageSquarePlus className="size-4" aria-hidden="true" />
					<span className="hidden sm:inline">Hội thoại mới</span>
				</Button>
			</header>

			<div className="flex min-h-0 flex-1">
				{/* Desktop conversation history rail */}
				<aside className="hidden w-64 shrink-0 flex-col border-r border-border-subtle bg-surface-default p-3 md:flex">
					<p className="px-2 pb-2 text-xs font-semibold text-text-muted">Phiên trò chuyện gần đây</p>
					<div className="flex-1 space-y-1 overflow-y-auto">
						{(conversations?.items ?? []).map((conv) => (
							<button
								key={conv.id}
								type="button"
								onClick={() => setActiveId(conv.id)}
								className={cn(
									'w-full truncate rounded-control px-3 py-2 text-left text-sm transition-colors cursor-pointer',
									conv.id === activeId
										? 'bg-brand-subtle font-semibold text-on-brand-subtle'
										: 'text-text-subtle hover:bg-surface-subtle',
								)}
							>
								{conv.title || 'Phiên hỏi đáp'}
							</button>
						))}
					</div>
				</aside>

				{/* Chat Panel */}
				<main className="mx-auto flex min-w-0 max-w-4xl flex-1 flex-col px-4 py-4">
					<div className="flex-1 space-y-4 overflow-y-auto pb-4">
						{errorMsg && (
							<Alert tone="danger" title="Chưa nhận được phản hồi">
								{errorMsg}
							</Alert>
						)}

						{!detail?.messages.length && !streamingText && (
							<div className="flex flex-col items-center justify-center py-12 text-center">
								<div className="mb-3 flex size-12 items-center justify-center rounded-full bg-brand-subtle text-brand-strong">
									<Sparkles className="size-6" aria-hidden="true" />
								</div>
								<h2 className="type-h3 text-text-default">Bạn đang thắc mắc điều gì?</h2>
								<p className="mt-1 max-w-md text-sm text-text-subtle">
									Nội dung trò chuyện hoàn toàn riêng tư và chỉ hiển thị cho bạn.
								</p>
								<div className="mt-5 flex flex-wrap justify-center gap-2">
									{QUICK_PROMPTS.map((prompt) => (
										<PromptChip
											key={prompt}
											onClick={() => void handleSend(prompt)}
											className="min-h-[38px] px-3.5 text-text-default hover:bg-brand-subtle/40 hover:text-text-default"
										>
											{prompt}
										</PromptChip>
									))}
								</div>
							</div>
						)}

						{(detail?.messages ?? []).map((msg) => (
							<div
								key={msg.id}
								className={cn(
									'flex',
									msg.role === 'User' ? 'justify-end' : 'justify-start',
								)}
							>
								<div
									className={cn(
										'max-w-[85%] rounded-container px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap',
										msg.role === 'User'
											? 'bg-brand-default text-white'
											: 'border border-border-subtle bg-surface-default text-text-default shadow-card',
									)}
								>
									{msg.content}
								</div>
							</div>
						))}

						{streamingText && (
							<div className="flex justify-start">
								<div className="max-w-[85%] rounded-container border border-border-subtle bg-surface-default px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-text-default shadow-card">
									{streamingText}
								</div>
							</div>
						)}
					</div>

					{/* Composer */}
					<form
						onSubmit={(e) => {
							e.preventDefault();
							void handleSend();
						}}
						className="flex items-center gap-2 rounded-container border border-border-subtle bg-surface-default p-3 shadow-card"
					>
						<label htmlFor="tutor-input" className="sr-only">
							Câu hỏi gửi Gia sư AI
						</label>
						<Input
							id="tutor-input"
							className="border-transparent bg-transparent"
							value={input}
							onChange={(e) => setInput(e.target.value)}
							placeholder="Nhập câu hỏi của bạn..."
							disabled={isStreaming}
						/>
						<Button type="submit" variant="primary" isLoading={isStreaming} disabled={!input.trim()}>
							<Send className="size-4" aria-hidden="true" />
							<span className="hidden sm:inline">Gửi</span>
						</Button>
					</form>
				</main>
			</div>
		</div>
	);
}
