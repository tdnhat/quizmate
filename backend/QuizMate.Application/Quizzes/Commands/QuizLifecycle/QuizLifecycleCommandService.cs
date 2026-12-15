using QuizMate.Domain.Common;
using QuizMate.Application.Quizzes.Commands.Quizzes;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Commands.QuizLifecycle
{
    internal sealed class QuizLifecycleCommandService : IQuizLifecycleCommandService
    {
        private readonly IQuizRepository _quizRepo;
        private readonly IQuizPermissionChecker _quizPermissionChecker;
        private readonly IUnitOfWork _unitOfWork;

        public QuizLifecycleCommandService(IQuizRepository quizRepo
            , IQuizPermissionChecker quizPermissionChecker
            , IUnitOfWork unitOfWork)
        {
            _quizRepo = quizRepo;
            _quizPermissionChecker = quizPermissionChecker;
            _unitOfWork = unitOfWork;
        }

        public async Task<int> ArchiveAsync(int id, uint? expectedDraftVersion, CancellationToken cancellationToken)
        {
            var quiz = await GetManagedAsync(id, cancellationToken);
            QuizDraftVersion.EnsureCurrent(quiz, expectedDraftVersion);
            quiz.Archive();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return quiz.Id;
        }

        public async Task<int> ReactivateAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await GetManagedAsync(id, cancellationToken);
            quiz.Reactivate();
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return quiz.Id;
        }

        public async Task<int> SetVisibilityAsync(int id, bool isPublic, CancellationToken cancellationToken)
        {
            var quiz = await GetManagedAsync(id, cancellationToken);
            quiz.SetVisibility(isPublic);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return quiz.Id;
        }

        /// <summary>The quiz row only: none of these changes touches the questions.</summary>
        private async Task<Quiz> GetManagedAsync(int id, CancellationToken cancellationToken)
        {
            var quiz = await _quizRepo.GetAsync(candidate => candidate.Id == id, cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");
            _quizPermissionChecker.EnsureCanManage(quiz);
            return quiz;
        }
    }
}
