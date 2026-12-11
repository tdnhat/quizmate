using System.Linq.Expressions;
using QuizMate.Application.Abstractions;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Application.Quizzes
{
    internal interface IQuizPermissionChecker : IFeatureService
    {
        Expression<Func<Quiz, bool>> GetReadFilter();

        IQueryable<Quiz> GetReadableQuery();

        Task<bool> CanReadAsync(int quizId, CancellationToken cancellationToken);

        Task EnsureCanReadAsync(int quizId, CancellationToken cancellationToken);

        bool CanManage(Quiz quiz);

        void EnsureCanManage(Quiz quiz);
    }
}
