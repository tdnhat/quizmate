using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Quizzes.Requests;
using QuizMate.Contracts.Quizzes.Responses;

namespace QuizMate.Application.Quizzes.Commands.Quizzes
{
    internal interface IQuizCommandService : IFeatureService
    {
        Task<QuizResponse> CreateAsync(CreateQuizRequest request, CancellationToken cancellationToken);

        Task<QuizResponse> UpdateAsync(int id, UpdateQuizRequest request, CancellationToken cancellationToken);

        Task DeleteAsync(int id, CancellationToken cancellationToken);
    }
}
