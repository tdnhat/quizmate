using QuizMate.Application.Abstractions;
using QuizMate.Contracts.SavedQuizzes.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Commands.SavedQuizzes
{
    /// <summary>Saving and unsaving quizzes for the current user. A quiz the caller cannot read is not found.</summary>
    internal sealed class SavedQuizCommandService : ISavedQuizCommandService
    {
        private readonly ISavedQuizRepository savedQuizRepo;
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;

        public SavedQuizCommandService(ISavedQuizRepository savedQuizRepo
            , IQuizPermissionChecker quizPermissions
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser)
        {
            _savedQuizRepo = savedQuizRepo;
            _quizPermissions = quizPermissions;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
        }

        public async Task<SavedQuizStatusResponse> ToggleAsync(int quizId, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            await _quizPermissions.EnsureCanReadAsync(quizId, cancellationToken);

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
