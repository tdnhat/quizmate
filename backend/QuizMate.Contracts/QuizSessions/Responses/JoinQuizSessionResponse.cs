namespace QuizMate.Contracts.QuizSessions.Responses
{
    public sealed class JoinQuizSessionResponse
    {
        public QuizSessionParticipantJoinedMessage Participant { get; set; } = new();
        public LiveQuestionResponse? CurrentQuestion { get; set; }
    }
}
