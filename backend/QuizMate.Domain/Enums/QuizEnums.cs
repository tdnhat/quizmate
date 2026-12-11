namespace QuizMate.Domain.Enums
{
    public enum QuizDifficulty
    {
        Beginner,
        Intermediate,
        Advanced,
    }

    public enum QuestionType
    {
        SingleChoice,

        MultipleChoice,

        TrueFalse,

        FillInTheBlank,

        Matching,

        Ordering,
    }

    public enum CognitiveLevel
    {
        Remember,
        Understand,
        Apply,
        Analyze,
    }

    public enum ContentFormat
    {
        PlainText,
        MarkdownLatex,
    }

    public enum QuizStatus
    {
        Draft,
        Published,
        Archived,

        PublishedCopy,
    }

    public enum QuizPublishStatus
    {
        InProgress,
        Succeeded,
        Failed,
    }
}
