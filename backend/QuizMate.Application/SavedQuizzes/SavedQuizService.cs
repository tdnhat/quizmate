using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.Common;
using QuizMate.Contracts.Quiz;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.SavedQuizzes
{
    /// <summary>The current user's saved (bookmarked) quizzes.</summary>
    internal sealed class SavedQuizService(IUnitOfWork unitOfWork, ICurrentUser currentUser)
    {
        /// <summary>Saves the quiz, or removes the save if it exists. Returns whether the quiz is saved now.</summary>
        public async Task<bool> ToggleAsync(int quizId, CancellationToken cancellationToken)
        {
            var userId = currentUser.Id;
            await EnsureQuizIsReadableAsync(quizId, cancellationToken);

            var existing = await unitOfWork.SavedQuizRepository.FindAsync(quizId, userId, cancellationToken);
            if (existing != null)
            {
                unitOfWork.SavedQuizRepository.Remove(existing);
            }
            else
            {
                unitOfWork.SavedQuizRepository.Add(new SavedQuiz { QuizId = quizId, AppUserId = userId });
            }
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return existing == null;
        }

        public async Task<bool> IsSavedAsync(int quizId, CancellationToken cancellationToken)
        {
            var userId = currentUser.Id;
            await EnsureQuizIsReadableAsync(quizId, cancellationToken);
            return await unitOfWork.SavedQuizRepository.IsSavedAsync(quizId, userId, cancellationToken);
        }

        public async Task<PagingResult<QuizSummaryDto>> ListAsync(QuizQueryObject query, CancellationToken cancellationToken)
        {
            var filter = query.ToFilter();
            var (items, totalCount) = await unitOfWork.SavedQuizRepository.ListQuizzesAsync(
                currentUser.Id, filter, QuizProjections.ToSummary, QuizAccess.CanRead(currentUser), cancellationToken);
            return new PagingResult<QuizSummaryDto>(items, totalCount, filter.Page, filter.PageSize);
        }

        private async Task EnsureQuizIsReadableAsync(int quizId, CancellationToken cancellationToken)
        {
            if (!await unitOfWork.QuizRepository.ExistsAsync(quizId, cancellationToken, QuizAccess.CanRead(currentUser)))
            {
                throw NotFoundException.For(nameof(Quiz), quizId);
            }
        }
    }
}
