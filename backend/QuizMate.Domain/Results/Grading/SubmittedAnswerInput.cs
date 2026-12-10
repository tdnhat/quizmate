namespace QuizMate.Domain.Results.Grading
{
    public sealed record MatchingPairInput(int AnswerId, string MatchedText);

    public sealed record SubmittedAnswerInput(
        int QuestionId,
        int? AnswerId = null,
        IReadOnlyList<int>? SelectedAnswerIds = null,
        string? TextAnswer = null,
        IReadOnlyList<MatchingPairInput>? MatchingPairs = null,
        IReadOnlyList<int>? OrderedAnswerIds = null);
}
