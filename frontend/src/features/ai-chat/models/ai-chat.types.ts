import type { DraftVersion } from '@/shared/types/ids';

export type AiConversationMode = 'StudioCopilot' | 'StudyTutor';
export type AiMessageRole = 'User' | 'Assistant';
export type AiProposalStatus = 'None' | 'Pending' | 'Applied' | 'Dismissed';
export type AiProposalAction = 'Append' | 'ReplaceQuestions';

export interface AiProposedAnswer {
	text: string;
	isCorrect: boolean;
	explanation?: string | null;
	matchText?: string | null;
	orderIndex?: number | null;
}

export interface AiProposedQuestion {
	targetQuestionId?: number | null;
	text: string;
	questionType: string;
	cognitiveLevel: string;
	points: number;
	explanation?: string | null;
	answers: AiProposedAnswer[];
}

export interface AiProposalPayload {
	action: AiProposalAction | string;
	summary?: string | null;
	questions: AiProposedQuestion[];
	missingQuestionCount?: number;
}

export interface AiMessageResponse {
	id: number;
	role: AiMessageRole;
	content: string;
	proposalJson?: string | null;
	proposalStatus: AiProposalStatus;
	inputTokens?: number | null;
	outputTokens?: number | null;
	createdAt: string;
}

export interface AiConversationSummaryResponse {
	id: number;
	mode: AiConversationMode;
	title: string;
	quizId?: number | null;
	topicId?: number | null;
	resultId?: number | null;
	mistakeEntryId?: number | null;
	isArchived: boolean;
	messageCount: number;
	createdAt: string;
	updatedAt?: string | null;
}

export interface AiConversationDetailsResponse {
	id: number;
	mode: AiConversationMode;
	title: string;
	quizId?: number | null;
	topicId?: number | null;
	resultId?: number | null;
	mistakeEntryId?: number | null;
	isArchived: boolean;
	createdAt: string;
	updatedAt?: string | null;
	messages: AiMessageResponse[];
}

export interface CreateAiConversationRequest {
	mode: AiConversationMode;
	title?: string | null;
	quizId?: number | null;
	topicId?: number | null;
	resultId?: number | null;
	mistakeEntryId?: number | null;
}

export interface ListAiConversationsRequest {
	mode?: AiConversationMode;
	quizId?: number;
	includeArchived?: boolean;
	page?: number;
	pageSize?: number;
}

export interface SendAiMessageRequest {
	content: string;
	sourceText?: string | null;
	requestProposal?: boolean;
	questionCount?: number | null;
	questionTypes?: string[];
	cognitiveLevels?: string[];
	includeExplanations?: boolean;
}

export interface ApplyAiProposalRequest {
	quizId?: number | null;
	expectedDraftVersion?: DraftVersion;
	action?: AiProposalAction;
}

export interface AiChatStreamEvent {
	type: 'delta' | 'proposal' | 'done' | 'error';
	delta?: string;
	proposal?: AiProposalPayload;
	userMessageId?: number;
	assistantMessageId?: number;
	inputTokens?: number;
	outputTokens?: number;
	errorMessage?: string;
}

export function parseProposalJson(proposalJson?: string | null): AiProposalPayload | null {
	if (!proposalJson) return null;
	try {
		return JSON.parse(proposalJson) as AiProposalPayload;
	} catch {
		return null;
	}
}
