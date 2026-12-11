using QuizMate.Application.Abstractions;
using QuizMate.Contracts.SavedQuizzes.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Commands.SavedQuizzes
{
    internal sealed class SavedQuizCommandService : ISavedQuizCommandService
    {
        private readonly ISavedQuizRepository _savedQuizRepo;
        private readonly IQuizPermissionChecker _quizPermissionChecker;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;

        public SavedQuizCommandService(ISavedQuizRepository savedQuizRepo
            , IQuizPermissionChecker quizPermissionChecker
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser)
        {
            _savedQuizRepo = savedQuizRepo;
            _quizPermissionChecker = quizPermissionChecker;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        public async Task<SavedQuizStatusResponse> ToggleAsync(int quizId, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            await _quizPermissionChecker.EnsureCanReadAsync(quizId, cancellationToken);

            var existing = await _savedQuizRepo.FindAsync(quizId, userId, cancellationToken);
            if (existing != null)
            {
                _savedQuizRepo.Remove(existing);
            }
            else
            {
                _savedQuizRepo.Add(SavedQuiz.Create(quizId, userId));
            }
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return new SavedQuizStatusResponse(existing == null);
        }
    }
}
