using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.AiChat.Entities;

public partial class AiMessage : AuditEntity
{
    public const int ContentMaxLength = 32000;

    protected AiMessage()
    {
    }

    public int ConversationId { get; private set; }
    public AiMessageRole Role { get; private set; }
    public string Content { get; private set; } = string.Empty;
    public string? ProposalJson { get; private set; }
    public AiProposalStatus ProposalStatus { get; private set; } = AiProposalStatus.None;
    public int? InputTokens { get; private set; }
    public int? OutputTokens { get; private set; }

    public virtual AiConversation Conversation { get; protected set; } = null!;

    internal static AiMessage CreateUser(AiConversation conversation, string content)
    {
        var normalized = NormalizeContent(content, allowEmpty: false);
        return new AiMessage
        {
            Conversation = conversation,
            ConversationId = conversation.Id,
            Role = AiMessageRole.User,
            Content = normalized,
            ProposalStatus = AiProposalStatus.None,
        };
    }

    internal static AiMessage CreateAssistant(
        AiConversation conversation,
        string content,
        string? proposalJson,
        int? inputTokens,
        int? outputTokens)
    {
        var hasProposal = !string.IsNullOrWhiteSpace(proposalJson);
        var normalized = NormalizeContent(content, allowEmpty: hasProposal);

        return new AiMessage
        {
            Conversation = conversation,
            ConversationId = conversation.Id,
            Role = AiMessageRole.Assistant,
            Content = normalized,
            ProposalJson = hasProposal ? proposalJson : null,
            ProposalStatus = hasProposal ? AiProposalStatus.Pending : AiProposalStatus.None,
            InputTokens = inputTokens,
            OutputTokens = outputTokens,
        };
    }

    internal void MarkProposalApplied()
    {
        if (ProposalStatus != AiProposalStatus.Pending)
        {
            throw new ConflictException("Only a pending proposal can be applied.");
        }

        ProposalStatus = AiProposalStatus.Applied;
    }

    internal void DismissProposal()
    {
        if (ProposalStatus != AiProposalStatus.Pending)
        {
            throw new ConflictException("Only a pending proposal can be dismissed.");
        }

        ProposalStatus = AiProposalStatus.Dismissed;
    }

    private static string NormalizeContent(string? content, bool allowEmpty)
    {
        var trimmed = content?.Trim() ?? string.Empty;
        if (!allowEmpty && trimmed.Length == 0)
        {
            throw new BadRequestException("Message content is required.");
        }

        if (trimmed.Length > ContentMaxLength)
        {
            throw new BadRequestException($"Message content cannot exceed {ContentMaxLength} characters.");
        }

        return trimmed;
    }
}
