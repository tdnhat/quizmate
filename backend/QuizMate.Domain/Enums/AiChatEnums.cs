namespace QuizMate.Domain.Enums;

public enum AiConversationMode
{
    StudioCopilot,

    StudyTutor,
}

public enum AiMessageRole
{
    User,

    Assistant,
}

public enum AiProposalStatus
{
    None,

    Pending,

    Applied,

    Dismissed,
}
