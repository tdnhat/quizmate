using QuizMate.Application.Abstractions;

namespace QuizMate.Application.Assignments
{
    /// <summary>
    /// Finds the quizzes a student is assigned as an exam whose answers are still hidden. While an exam is hidden, nothing
    /// may show the student whether their answers to that quiz were right: no solo attempt and no mistake notebook entry.
    /// </summary>
    internal interface IUnrevealedExamProvider : IFeatureService
    {
        Task<List<int>> GetQuizIdsAsync(int studentId, CancellationToken cancellationToken);
    }
}
