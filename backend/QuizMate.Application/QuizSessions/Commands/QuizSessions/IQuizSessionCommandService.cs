using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizSessions.Responses;

namespace QuizMate.Application.QuizSessions.Commands.QuizSessions
{
    internal interface IQuizSessionCommandService : IFeatureService
    {
        Task<int> CreateAsync(int quizId, int? classroomId, CancellationToken cancellationToken);

        Task EndAsync(int id, CancellationToken cancellationToken);

        Task StartAsync(int sessionId, CancellationToken cancellationToken);

        Task NextQuestionAsync(int sessionId, CancellationToken cancellationToken);

        Task EndLiveAsync(int sessionId, CancellationToken cancellationToken);

        Task<SubscribeQuizSessionHostResponse> SubscribeHostAsync(int sessionId, CancellationToken cancellationToken);
    }
}
