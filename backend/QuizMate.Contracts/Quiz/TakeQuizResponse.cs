namespace QuizMate.Contracts.Quiz
{
    public sealed class TakeQuizResponse : QuizSummaryDto
    {
        public List<TakeQuizQuestionResponse> Questions { get; init; } = [];
    }

    public sealed record TakeQuizQuestionResponse(
        int Id, string Text, string QuestionType, int Points, string? ImageUrl,
        List<TakeQuizAnswerResponse> Answers);

    public sealed record TakeQuizAnswerResponse(int Id, string Text);
}
