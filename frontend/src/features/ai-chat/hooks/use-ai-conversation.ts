import { useCallback, useEffect, useRef, useState } from 'react';
import { isApiError } from '@/shared/api/api-error';
import type { DraftVersion } from '@/shared/types/ids';
import { aiChatApi } from '../api/ai-chat.api';
import type {
	AiConversationMode,
	AiMessageResponse,
	AiProposalAction,
	AiProposalPayload,
	SendAiMessageRequest,
} from '../models/ai-chat.types';

export interface UseAiConversationOptions {
	mode: AiConversationMode;
	quizId?: number | null;
	topicId?: number | null;
	resultId?: number | null;
	mistakeEntryId?: number | null;
	title?: string | null;
}

export function useAiConversation({
	mode,
	quizId,
	topicId,
	resultId,
	mistakeEntryId,
	title,
}: UseAiConversationOptions) {
	const [conversationId, setConversationId] = useState<number | null>(null);
	const [messages, setMessages] = useState<AiMessageResponse[]>([]);
	const [streamingText, setStreamingText] = useState('');
	const [isStreaming, setIsStreaming] = useState(false);
	const [isLoadingHistory, setIsLoadingHistory] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [conflictMessage, setConflictMessage] = useState<string | null>(null);
	const abortRef = useRef<AbortController | null>(null);

	useEffect(() => {
		return () => {
			abortRef.current?.abort();
		};
	}, []);

	const loadExisting = useCallback(async (id: number) => {
		setIsLoadingHistory(true);
		setError(null);
		try {
			const details = await aiChatApi.getById(id);
			setConversationId(details.id);
			setMessages(details.messages);
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Unable to load conversation.');
		} finally {
			setIsLoadingHistory(false);
		}
	}, []);

	useEffect(() => {
		if (!quizId || mode !== 'StudioCopilot') return;
		let cancelled = false;
		setIsLoadingHistory(true);
		aiChatApi
			.list({ mode, quizId, includeArchived: false, page: 1, pageSize: 1 })
			.then(async (page) => {
				if (cancelled) return;
				const latest = page.items[0];
				if (latest) {
					const details = await aiChatApi.getById(latest.id);
					if (cancelled) return;
					setConversationId(details.id);
					setMessages(details.messages);
				}
			})
			.catch(() => {
				// Leave empty conversation ready to create on first send.
			})
			.finally(() => {
				if (!cancelled) setIsLoadingHistory(false);
			});
		return () => {
			cancelled = true;
		};
	}, [mode, quizId]);

	const ensureConversation = useCallback(
		async (signal: AbortSignal): Promise<number> => {
			if (conversationId !== null) return conversationId;
			const created = await aiChatApi.create({
				mode,
				title: title ?? undefined,
				quizId: mode === 'StudioCopilot' ? (quizId ?? null) : null,
				topicId: topicId ?? null,
				resultId: mode === 'StudyTutor' ? (resultId ?? null) : null,
				mistakeEntryId: mode === 'StudyTutor' ? (mistakeEntryId ?? null) : null,
			});
			if (!signal.aborted) setConversationId(created.id);
			return created.id;
		},
		[conversationId, mode, title, quizId, topicId, resultId, mistakeEntryId],
	);

	const startNewConversation = useCallback(() => {
		abortRef.current?.abort();
		setConversationId(null);
		setMessages([]);
		setStreamingText('');
		setError(null);
		setConflictMessage(null);
		setIsStreaming(false);
	}, []);

	const stopStreaming = useCallback(() => {
		abortRef.current?.abort();
		setStreamingText('');
		setIsStreaming(false);
	}, []);

	const sendMessage = useCallback(
		async (request: SendAiMessageRequest) => {
			if (isStreaming) return;
			setError(null);
			setConflictMessage(null);
			setStreamingText('');
			setIsStreaming(true);

			const tempUserId = -Date.now();
			const optimisticUser: AiMessageResponse = {
				id: tempUserId,
				role: 'User',
				content: request.content,
				proposalStatus: 'None',
				createdAt: new Date().toISOString(),
			};
			setMessages((prev) => [...prev, optimisticUser]);

			const controller = new AbortController();
			abortRef.current = controller;

			let accumulated = '';
			let receivedProposal: AiProposalPayload | undefined;
			let assistantId = -Date.now() - 1;
			let userId = tempUserId;

			try {
				const activeId = await ensureConversation(controller.signal);
				if (controller.signal.aborted) return;

				await aiChatApi.streamMessage(
					activeId,
					request,
					(event) => {
						if (controller.signal.aborted) return;
						if (event.type === 'delta' && event.delta) {
							accumulated += event.delta;
							setStreamingText(accumulated);
						} else if (event.type === 'proposal' && event.proposal) {
							receivedProposal = event.proposal;
							if (event.assistantMessageId) assistantId = event.assistantMessageId;
							if (event.userMessageId) userId = event.userMessageId;
						} else if (event.type === 'done') {
							if (event.assistantMessageId) assistantId = event.assistantMessageId;
							if (event.userMessageId) userId = event.userMessageId;
							setMessages((prev) => {
								const next = prev.map((msg) =>
									msg.id === tempUserId ? { ...msg, id: userId } : msg,
								);
								return [
									...next,
									{
										id: assistantId,
										role: 'Assistant',
										content: accumulated || receivedProposal?.summary || '',
										proposalJson: receivedProposal
											? JSON.stringify(receivedProposal)
											: null,
										proposalStatus: receivedProposal ? 'Pending' : 'None',
										inputTokens: event.inputTokens ?? null,
										outputTokens: event.outputTokens ?? null,
										createdAt: new Date().toISOString(),
									},
								];
							});
							setStreamingText('');
						} else if (event.type === 'error') {
							setError(event.errorMessage || 'AI failed to generate a response.');
							setStreamingText('');
						}
					},
					controller.signal,
				);
			} catch (err) {
				if (!controller.signal.aborted) {
					setError(err instanceof Error ? err.message : 'Unable to send message.');
					setStreamingText('');
				}
			} finally {
				if (abortRef.current === controller) {
					setIsStreaming(false);
					abortRef.current = null;
				}
			}
		},
		[ensureConversation, isStreaming],
	);

	const applyProposal = useCallback(
		async (
			messageId: number,
			options: {
				expectedDraftVersion?: DraftVersion;
				quizId?: number | null;
				action?: AiProposalAction;
			},
		) => {
			if (conversationId === null) return null;
			setError(null);
			setConflictMessage(null);
			try {
				const result = await aiChatApi.applyProposal(conversationId, messageId, options);
				setMessages((prev) =>
					prev.map((msg) =>
						msg.id === messageId ? { ...msg, proposalStatus: 'Applied' } : msg,
					),
				);
				return result;
			} catch (err) {
				if (isApiError(err) && err.status === 409) {
					setConflictMessage(err.message);
				} else {
					setError(err instanceof Error ? err.message : 'Failed to apply proposal.');
				}
				return null;
			}
		},
		[conversationId],
	);

	const dismissProposal = useCallback(
		async (messageId: number) => {
			if (conversationId === null) return;
			setError(null);
			try {
				await aiChatApi.dismissProposal(conversationId, messageId);
				setMessages((prev) =>
					prev.map((msg) =>
						msg.id === messageId ? { ...msg, proposalStatus: 'Dismissed' } : msg,
					),
				);
			} catch (err) {
				setError(err instanceof Error ? err.message : 'Failed to dismiss proposal.');
			}
		},
		[conversationId],
	);

	const markLocalProposalApplied = useCallback((messageId: number) => {
		setMessages((prev) =>
			prev.map((msg) => (msg.id === messageId ? { ...msg, proposalStatus: 'Applied' } : msg)),
		);
	}, []);

	return {
		conversationId,
		messages,
		streamingText,
		isStreaming,
		isLoadingHistory,
		error,
		conflictMessage,
		loadExisting,
		startNewConversation,
		stopStreaming,
		sendMessage,
		applyProposal,
		dismissProposal,
		markLocalProposalApplied,
	};
}
