namespace QuizMate.Domain.Enums
{
    /// <summary>How hard a quiz is. Stored and sent as the member name.</summary>
    public enum QuizDifficulty
    {
        Beginner,
        Intermediate,
        Advanced,
    }

    /// <summary>How a quiz is answered. Stored and sent as the member name.</summary>
    public enum QuestionType
    {
        /// <summary>One correct answer among two or more.</summary>
        SingleChoice,

        /// <summary>Two answers, true and false.</summary>
        TrueFalse,
    }

    /// <summary>Authoring and publication state of a quiz. Stored and sent as the member name.</summary>
    public enum QuizStatus
    {
        /// <summary>The quiz has never been published.</summary>
        Draft,
        Published,
        Archived,

        /// <summary>An immutable published copy of a quiz. Never addressed directly by authoring or public reads.</summary>
        PublishedCopy,
    }

    /// <summary>Progress of one publish request. Stored and sent as the member name.</summary>
    public enum QuizPublishStatus
    {
        InProgress,
        Succeeded,
        Failed,
    }
}
