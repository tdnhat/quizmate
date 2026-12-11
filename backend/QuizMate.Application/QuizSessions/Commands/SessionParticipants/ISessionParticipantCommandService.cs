using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizSessions.Requests;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions.Commands.SessionParticipants
{
    internal interface ISessionParticipantCommandService : IFeatureService
    {
        Task<CreateGuestSessionTokenResponse> CreateGuestTokenAsync(int sessionId, string joinCode, string displayName, CancellationToken cancellationToken);

        Task<JoinQuizSessionResponse> JoinAsync(int sessionId, string? joinCode, CancellationToken cancellationToken);

        Task LeaveAsync(string connectionId, CancellationToken cancellationToken);

        Task<SubmitQuizSessionAnswerResponse> SubmitAnswerAsync(int sessionId, SubmitQuizSessionAnswerRequest request, CancellationToken cancellationToken);
    }
}
