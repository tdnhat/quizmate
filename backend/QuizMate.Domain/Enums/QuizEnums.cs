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
        Draft,
        Published,
        Archived,
    }
}
