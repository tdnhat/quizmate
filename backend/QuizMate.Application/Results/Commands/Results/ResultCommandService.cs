using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Results.Commands.Results
{
    /// <summary>Grading solo attempts. A quiz the caller cannot read is not found.</summary>
    internal sealed class ResultCommandService : IResultCommandService
    {
        private readonly IResultRepository _resultRepository;
        private readonly IQuizRepository _quizRepository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public ResultCommandService(IResultRepository resultRepository
            , IQuizRepository quizRepository
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _resultRepository = resultRepository;
            _quizRepository = quizRepository;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        /// <summary>Grades the current user's answers on the server and counts the attempt on the quiz.</summary>
        public async Task<ResultResponse> SubmitAsync(SubmitResultRequest request, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            int? viewerId = _currentUser.IsAuthenticated ? userId : null;
            var isAdmin = _currentUser.IsAdmin;
            var quiz = await _quizRepository.GetWithQuestionsAsync(request.QuizId
                , cancellationToken
                , candidate => candidate.IsPublic || candidate.AppUserId == viewerId || isAdmin)
                ?? throw NotFoundException.For(nameof(Quiz), request.QuizId);

            var answers = (request.ResultAnswers ?? []).Select(answer => (answer.QuestionId, answer.AnswerId));
            var result = Result.Submit(quiz, userId, request.TimeTaken, answers, _timeProvider.GetUtcNow().UtcDateTime);

            // QuizCompletedDomainEvent makes this save one transaction with the completion count
            _resultRepository.Add(result);
            await _unitOfWork.SaveChangesAsync(cancellationToken);

            return await _resultRepository.GetQuery(saved => saved.Id == result.Id)
                .AsNoTracking()
                .AsSplitQuery()
                .Select(ResultResponse.GetSelection())
                .SingleAsync(cancellationToken);
        }
    }
}
