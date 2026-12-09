using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Repositories;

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

        /// <summary>Throws <see cref="NotFoundException"/> unless the quiz exists and the caller can read it.</summary>
        public static async Task EnsureReadableAsync(
            IQuizRepository quizRepository, ICurrentUser currentUser, int quizId, CancellationToken cancellationToken)
        {
            if (!await quizRepository.GetQuery(CanRead(currentUser)).AnyAsync(quiz => quiz.Id == quizId, cancellationToken))
            {
                throw NotFoundException.For(nameof(Quiz), quizId);
            }
        }
    }
}
