namespace QuizMate.Domain.Enums
{
    /// <summary>How hard a quiz is. Stored and sent as the member name.</summary>
    public enum QuizDifficulty
    {
        Beginner,
        Intermediate,
        Advanced,
    }

    /// <summary>How a question is answered. Stored and sent as the member name.</summary>
    public enum QuestionType
    {
        /// <summary>One correct answer among two or more.</summary>
        SingleChoice,

        /// <summary>One or more correct answers among two or more.</summary>
        MultipleChoice,

        /// <summary>Two answers, true and false.</summary>
        TrueFalse,

        /// <summary>Free-text short answer matched against normalized accepted answers.</summary>
        FillInTheBlank,

        /// <summary>Pairs left items (Text) with right items (MatchText).</summary>
        Matching,

        /// <summary>Arrange items in the sequence defined by OrderIndex.</summary>
        Ordering,
    }

    /// <summary>Bloom-aligned pedagogical thinking tier on a question.</summary>
    public enum CognitiveLevel
    {
        Remember,
        Understand,
        Apply,
        Analyze,
    }

    /// <summary>How question text and explanations are formatted.</summary>
    public enum ContentFormat
    {
        PlainText,
        MarkdownLatex,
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
