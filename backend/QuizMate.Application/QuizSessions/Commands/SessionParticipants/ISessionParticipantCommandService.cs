using QuizMate.Application.Abstractions;

namespace QuizMate.Application.QuizSessions.Commands.SessionParticipants
{
    internal interface ISessionParticipantCommandService : IFeatureService
    {
        Task<JoinSessionResult> JoinAsync(int sessionId, string connectionId, string? joinCode, CancellationToken cancellationToken);

        Task<LeaveSessionResult?> LeaveAsync(string connectionId, CancellationToken cancellationToken);

        Task<SubmitAnswerResult> SubmitAnswerAsync(int sessionId, int questionId, int answerId, int? timeTaken, CancellationToken cancellationToken);
    }
}
