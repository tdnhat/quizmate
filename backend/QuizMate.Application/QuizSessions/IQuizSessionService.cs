using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizSession;

namespace QuizMate.Application.QuizSessions
{
    internal interface IQuizSessionService : IFeatureService
    {
        Task<CreateQuizSessionResponse> CreateAsync(int quizId, CancellationToken cancellationToken);

        Task<QuizSessionDetailsResponse> GetByIdAsync(int id, CancellationToken cancellationToken);

        Task<QuizSessionJoinInfoResponse> GetByJoinCodeAsync(string joinCode, CancellationToken cancellationToken);

        Task<List<HostedQuizSessionResponse>> ListHostedAsync(CancellationToken cancellationToken);

        Task<QuizSessionResultResponse> GetResultsAsync(int id, CancellationToken cancellationToken);

        Task EndAsync(int id, CancellationToken cancellationToken);

        Task<JoinSessionResult> JoinAsync(int sessionId, string connectionId, string? joinCode, CancellationToken cancellationToken);

        Task<LeaveSessionResult?> LeaveAsync(string connectionId, CancellationToken cancellationToken);

        Task<string> StartAsync(int sessionId, CancellationToken cancellationToken);

        Task<NextQuestionResult> NextQuestionAsync(int sessionId, CancellationToken cancellationToken);

        Task<SubmitAnswerResult> SubmitAnswerAsync(int sessionId, int questionId, int answerId, int? timeTaken, CancellationToken cancellationToken);

        Task<EndLiveSessionResult> EndLiveAsync(int sessionId, CancellationToken cancellationToken);
    }
}
