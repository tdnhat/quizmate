using QuizMate.Application.Abstractions;

namespace QuizMate.Application.QuizSessions.Commands.QuizSessions
{
    internal interface IQuizSessionCommandService : IFeatureService
    {
        Task<int> CreateAsync(int quizId, CancellationToken cancellationToken);

        Task EndAsync(int id, CancellationToken cancellationToken);

        Task StartAsync(int sessionId, CancellationToken cancellationToken);

        Task NextQuestionAsync(int sessionId, CancellationToken cancellationToken);

        Task EndLiveAsync(int sessionId, CancellationToken cancellationToken);
    }
}
