using QuizMate.Contracts.QuizSession;

namespace QuizMate.Contracts.QuizSessions.Responses
{
    /// <summary>
    /// Response of POST /api/quiz-sessions/{id}/join: the caller as a participant, and the question being played
    /// when the caller joins late.
    /// </summary>
    public sealed class JoinQuizSessionResponse
    {
        public ParticipantJoinedDto Participant { get; set; } = new();
        public LiveQuestionDto? CurrentQuestion { get; set; }
    }
}
