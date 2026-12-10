using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes
{
    /// <summary>Evaluates quiz readability and management permissions for the current user.</summary>
    internal sealed class QuizPermissionChecker : IQuizPermissionChecker
    {
        private readonly IQuizRepository _quizRepository;
        private readonly ICurrentUser _currentUser;

        public QuizPermissionChecker(IQuizRepository quizRepository
            , ICurrentUser currentUser)
        {
            _quizRepository = quizRepository;
            _currentUser = currentUser;
        }

        public Expression<Func<Quiz, bool>> GetReadFilter()
        {
            int? viewerId = _currentUser.IsAuthenticated ? _currentUser.Id : null;
            var isAdmin = _currentUser.IsAdmin;
            return quiz => (quiz.IsPublic && quiz.Status == QuizStatus.Published)
                || quiz.AppUserId == viewerId
                || isAdmin;
        }

        public IQueryable<Quiz> GetReadableQuery() =>
            _quizRepository.GetQuery(GetReadFilter());

        public Task<bool> CanReadAsync(int quizId, CancellationToken cancellationToken) =>
            GetReadableQuery().AnyAsync(quiz => quiz.Id == quizId, cancellationToken);

        public async Task EnsureCanReadAsync(int quizId, CancellationToken cancellationToken)
        {
            if (!await CanReadAsync(quizId, cancellationToken))
            {
                throw new NotFoundException("Quiz not found.");
            }
        }

        public bool CanManage(Quiz quiz) =>
            _currentUser.IsAdmin || (_currentUser.IsAuthenticated && quiz.IsOwnedBy(_currentUser.Id));

        public void EnsureCanManage(Quiz quiz)
        {
            if (!CanManage(quiz))
            {
                throw new ForbiddenException("Only the quiz owner or an admin can change this quiz.");
            }
        }
    }
}
