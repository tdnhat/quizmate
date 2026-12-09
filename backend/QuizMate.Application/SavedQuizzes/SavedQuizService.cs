using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quiz;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.SavedQuizzes
{
    /// <summary>The current user's saved (bookmarked) quizzes.</summary>
    internal sealed class SavedQuizService : ISavedQuizService
    {
        private readonly ISavedQuizRepository _savedQuizzes;
        private readonly IQuizRepository _quizzes;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;

        public SavedQuizService(ISavedQuizRepository savedQuizzes
            , IQuizRepository quizzes
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser)
        {
            _savedQuizzes = savedQuizzes;
            _quizzes = quizzes;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        /// <summary>Saves the quiz, or removes the save if it exists. Returns whether the quiz is saved now.</summary>
        public async Task<bool> ToggleAsync(int quizId, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            await EnsureQuizIsReadableAsync(quizId, cancellationToken);

            var existing = await _savedQuizzes.FindAsync(quizId, userId, cancellationToken);
            if (existing != null)
            {
                _savedQuizzes.Remove(existing);
            }
            else
            {
                _savedQuizzes.Add(SavedQuiz.Create(quizId, userId));
            }
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return existing == null;
        }

        public async Task<bool> IsSavedAsync(int quizId, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            await EnsureQuizIsReadableAsync(quizId, cancellationToken);
            return await _savedQuizzes.IsSavedAsync(quizId, userId, cancellationToken);
        }

        public Task<PagingResult<QuizSummaryResponse>> ListAsync(QuizQueryObject query, CancellationToken cancellationToken) =>
            _savedQuizzes.GetQuery()
                .AsNoTracking()
                .Where(sq => sq.AppUserId == _currentUser.Id)
                .Select(sq => sq.Quiz)
                .Where(GetQuizReadFilter())
                .ListPageAsync(query.ToFilter(), QuizSummaryResponse.GetSelection(), cancellationToken);

        private async Task EnsureQuizIsReadableAsync(int quizId, CancellationToken cancellationToken)
        {
            if (!await _quizzes.GetQuery(GetQuizReadFilter()).AnyAsync(quiz => quiz.Id == quizId, cancellationToken))
            {
                throw NotFoundException.For(nameof(Quiz), quizId);
            }
        }

        private Expression<Func<Quiz, bool>> GetQuizReadFilter()
        {
            int? viewerId = _currentUser.IsAuthenticated ? _currentUser.Id : null;
            var isAdmin = _currentUser.IsAdmin;
            return quiz => quiz.IsPublic || quiz.AppUserId == viewerId || isAdmin;
        }
    }
}
