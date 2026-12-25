using QuizMate.Contracts.AiChat.Responses;

namespace QuizMate.Application.AiChat;

public enum AiChatStreamEventType
{
    Delta,
    ToolCall,
    Proposal,
    Done,
    Error,
}

public sealed record AiChatStreamEvent(
    AiChatStreamEventType Type,
    string? Delta = null,
    AiProposalPayload? Proposal = null,
    int? UserMessageId = null,
    int? AssistantMessageId = null,
    int? InputTokens = null,
    int? OutputTokens = null,
    string? ErrorMessage = null,
    string? ToolName = null,
    string? ToolStatus = null);
