namespace QuizMate.Contracts.QuestionBank.Responses
{
    public sealed record MatrixAvailabilityCell(
        int TopicId,
        string CognitiveLevel,
        int AvailableCount);

    public sealed record MatrixAvailabilityResponse(
        int SubjectId,
        string Scope,
        List<MatrixAvailabilityCell> Cells,
        int TotalAvailable);
}
