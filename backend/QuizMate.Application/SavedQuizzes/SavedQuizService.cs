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
    internal sealed class SavedQuizService(
        ISavedQuizRepository savedQuizzes,
        IQuizRepository quizzes,
        IUnitOfWork unitOfWork,
        ICurrentUser currentUser) : IFeatureService
    {
        /// <summary>Saves the quiz, or removes the save if it exists. Returns whether the quiz is saved now.</summary>
        public async Task<bool> ToggleAsync(int quizId, CancellationToken cancellationToken)
        {
            var userId = currentUser.Id;
            await EnsureQuizIsReadableAsync(quizId, cancellationToken);

            var existing = await savedQuizzes.FindAsync(quizId, userId, cancellationToken);
            if (existing != null)
            {
                savedQuizzes.Remove(existing);
            }
            else
            {
                savedQuizzes.Add(SavedQuiz.Create(quizId, userId));
            }
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return existing == null;
        }

        public async Task<bool> IsSavedAsync(int quizId, CancellationToken cancellationToken)
        {
            var userId = currentUser.Id;
            await EnsureQuizIsReadableAsync(quizId, cancellationToken);
            return await savedQuizzes.IsSavedAsync(quizId, userId, cancellationToken);
        }

        public async Task<PagingResult<QuizSummaryDto>> ListAsync(QuizQueryObject query, CancellationToken cancellationToken)
        {
            var filter = query.ToFilter();
            var (items, totalCount) = await savedQuizzes.ListQuizzesAsync(
                currentUser.Id, filter, QuizProjections.ToSummary, QuizAccess.CanRead(currentUser), cancellationToken);
            return new PagingResult<QuizSummaryDto>(items, totalCount, filter.Page, filter.PageSize);
        }

        private async Task EnsureQuizIsReadableAsync(int quizId, CancellationToken cancellationToken)
        {
            if (!await quizzes.ExistsAsync(quizId, cancellationToken, QuizAccess.CanRead(currentUser)))
            {
                throw NotFoundException.For(nameof(Quiz), quizId);
            }
        }
    }
}
