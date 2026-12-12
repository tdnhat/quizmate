namespace QuizMate.Contracts.QuizSessions.Responses
{
    public sealed class SubscribeQuizSessionHostResponse
    {
        public LiveQuestionResponse? CurrentQuestion { get; set; }
    }
}
