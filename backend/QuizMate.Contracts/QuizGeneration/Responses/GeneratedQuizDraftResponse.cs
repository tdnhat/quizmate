namespace QuizMate.Contracts.QuizGeneration.Responses
{
    public sealed record GeneratedQuizDraftResponse(
        string Title,
        string? Description,
        string EducationStage,
        int SubjectId,
        int? TopicId,
        string Difficulty,
        int? TimeMinutes,
        int PassingScore,
        bool IsPublic,
        List<string> Tags,
        List<GeneratedQuizQuestionResponse> Questions)
    {
        public int? CurriculumId { get; init; }
        public int? GradeId { get; init; }

        /// <summary>Questions asked for that the AI did not return in usable form; the draft carries the rest.</summary>
        public int MissingQuestionCount { get; init; }
    }

    public sealed record GeneratedQuizQuestionResponse(
        string Text,
        string QuestionType,
        string CognitiveLevel,
        int Points,
        string? ImageUrl,
        string? Explanation,
        List<GeneratedQuizAnswerResponse> Answers);

    public sealed record GeneratedQuizAnswerResponse(string Text, bool IsCorrect, string? Explanation);
}
