using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.SavedQuizzes.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Repositories;

namespace QuizMate.Application.Quizzes.Commands.SavedQuizzes
{
    /// <summary>Saving and unsaving quizzes for the current user. A quiz the caller cannot read is not found.</summary>
    internal sealed class SavedQuizCommandService : ISavedQuizCommandService
    {
        private readonly ISavedQuizRepository _savedQuizRepository;
        private readonly IQuizRepository _quizRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;

        public SavedQuizCommandService(ISavedQuizRepository savedQuizRepository
            , IQuizRepository quizRepository
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser)
        {
            _savedQuizRepository = savedQuizRepository;
            _quizRepository = quizRepository;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        /// <summary>Saves the quiz, or removes the save if it exists.</summary>
        public async Task<SavedQuizStatusResponse> ToggleAsync(int quizId, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            await EnsureQuizIsReadableAsync(quizId, cancellationToken);

            var existing = await _savedQuizRepository.FindAsync(quizId, userId, cancellationToken);
            if (existing != null)
            {
                _savedQuizRepository.Remove(existing);
            }
            else
            {
                _savedQuizRepository.Add(SavedQuiz.Create(quizId, userId));
            }
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return new SavedQuizStatusResponse(existing == null);
        }

        private async Task EnsureQuizIsReadableAsync(int quizId, CancellationToken cancellationToken)
        {
            if (!await _quizRepository.GetQuery(GetQuizReadFilter()).AnyAsync(quiz => quiz.Id == quizId, cancellationToken))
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
