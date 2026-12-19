namespace QuizMate.Contracts.QuizSessions.Responses
{
    public sealed class JoinQuizSessionResponse
    {
        public QuizSessionParticipantJoinedMessage Participant { get; set; } = new();
        public LiveQuestionResponse? CurrentQuestion { get; set; }
        public CurrentQuestionSubmissionResponse? CurrentQuestionSubmission { get; set; }
    }

    public sealed class CurrentQuestionSubmissionResponse
    {
        public bool IsCorrect { get; set; }
        public decimal Points { get; set; }
        public int? TimeTaken { get; set; }
    }
}
