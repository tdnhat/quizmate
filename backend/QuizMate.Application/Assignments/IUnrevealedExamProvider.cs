using QuizMate.Application.Abstractions;

namespace QuizMate.Application.Assignments
{
    internal interface IUnrevealedExamProvider : IFeatureService
    {
        Task<List<int>> GetQuizIdsAsync(int studentId, CancellationToken cancellationToken);
    }
}
