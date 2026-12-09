using System.Linq.Expressions;
using QuizMate.Application.Abstractions;
using QuizMate.Domain.Entities;

namespace QuizMate.Application.Quizzes
{
    internal static class QuizAccess
    {
        public static Expression<Func<Quiz, bool>> CanRead(ICurrentUser currentUser)
        {
            int? userId = currentUser.IsAuthenticated ? currentUser.Id : null;
            var isAdmin = currentUser.IsAdmin;
            return quiz => quiz.IsPublic || quiz.AppUserId == userId || isAdmin;
        }
    }
}
