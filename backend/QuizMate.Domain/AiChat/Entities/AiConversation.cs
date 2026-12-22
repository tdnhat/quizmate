using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Domain.AiChat.Entities;

public partial class AiConversation : FullAuditEntity, IAggregateRoot
{
    public const int TitleMaxLength = 200;
    public const string DefaultTitle = "New conversation";

    protected AiConversation()
    {
    }

    public int UserId { get; private set; }
    public AiConversationMode Mode { get; private set; }
    public string Title { get; private set; } = DefaultTitle;
    public int? QuizId { get; private set; }
    public int? TopicId { get; private set; }
    public int? ResultId { get; private set; }
    public int? MistakeEntryId { get; private set; }
    public bool IsArchived { get; private set; }

    public virtual AppUser User { get; protected set; } = null!;
    public virtual Quiz? Quiz { get; protected set; }
    public virtual Topic? Topic { get; protected set; }
    public virtual Result? Result { get; protected set; }
    public virtual MistakeEntry? MistakeEntry { get; protected set; }
    public virtual List<AiMessage> Messages { get; protected set; } = [];

    public static AiConversation Create(
        int userId,
        AiConversationMode mode,
        string? title = null,
        int? quizId = null,
        int? topicId = null,
        int? resultId = null,
        int? mistakeEntryId = null)
    {
        if (userId <= 0)
        {
            throw new BadRequestException("A valid user is required.");
        }

        if (mode == AiConversationMode.StudioCopilot && (resultId.HasValue || mistakeEntryId.HasValue))
        {
            throw new BadRequestException("Studio Copilot conversations cannot be linked to a result or mistake entry.");
        }

        if (mode == AiConversationMode.StudyTutor && quizId.HasValue)
        {
            throw new BadRequestException("Study Tutor conversations cannot be linked to an authoring quiz.");
        }

        var normalizedTitle = string.IsNullOrWhiteSpace(title) ? DefaultTitle : title.Trim();
        if (normalizedTitle.Length > TitleMaxLength)
        {
            throw new BadRequestException($"Conversation title cannot exceed {TitleMaxLength} characters.");
        }

        return new AiConversation
        {
            UserId = userId,
            Mode = mode,
            Title = normalizedTitle,
            QuizId = quizId,
            TopicId = topicId,
            ResultId = resultId,
            MistakeEntryId = mistakeEntryId,
            IsArchived = false,
        };
    }

    public bool IsOwnedBy(int userId) => UserId == userId;

    public void Rename(string title)
    {
        var normalized = title?.Trim() ?? string.Empty;
        if (normalized.Length == 0)
        {
            throw new BadRequestException("Conversation title is required.");
        }

        if (normalized.Length > TitleMaxLength)
        {
            throw new BadRequestException($"Conversation title cannot exceed {TitleMaxLength} characters.");
        }

        Title = normalized;
    }

    public void Archive() => IsArchived = true;

    public void Unarchive() => IsArchived = false;

    public AiMessage AddUserMessage(string content)
    {
        EnsureNotArchived();
        var message = AiMessage.CreateUser(this, content);
        Messages.Add(message);
        return message;
    }

    public AiMessage AddAssistantMessage(
        string content,
        string? proposalJson = null,
        int? inputTokens = null,
        int? outputTokens = null)
    {
        EnsureNotArchived();
        var message = AiMessage.CreateAssistant(this, content, proposalJson, inputTokens, outputTokens);
        Messages.Add(message);
        return message;
    }

    public void MarkProposalApplied(int messageId)
    {
        EnsureNotArchived();
        var message = FindMessageOrThrow(messageId);
        message.MarkProposalApplied();
    }

    public void DismissProposal(int messageId)
    {
        EnsureNotArchived();
        var message = FindMessageOrThrow(messageId);
        message.DismissProposal();
    }

    private void EnsureNotArchived()
    {
        if (IsArchived)
        {
            throw new ConflictException("Archived conversations cannot be modified.");
        }
    }

    private AiMessage FindMessageOrThrow(int messageId) =>
        Messages.FirstOrDefault(message => message.Id == messageId)
        ?? throw new NotFoundException($"AI message {messageId} was not found in this conversation.");
}
