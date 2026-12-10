using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Contracts.Results.Responses;
using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;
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
        private readonly IQuizPermissionChecker _quizPermissions;
        private readonly IUnitOfWork _unitOfWork;
        private readonly ICurrentUser _currentUser;
        private readonly TimeProvider _timeProvider;

        public ResultCommandService(IResultRepository resultRepository
            , IQuizRepository quizRepository
            , IQuizPermissionChecker quizPermissions
            , IUnitOfWork unitOfWork
            , ICurrentUser currentUser
            , TimeProvider timeProvider)
        {
            _resultRepository = resultRepository;
            _quizRepository = quizRepository;
            _quizPermissions = quizPermissions;
            _unitOfWork = unitOfWork;
            _currentUser = currentUser;
            _timeProvider = timeProvider;
        }

        public async Task<ResultResponse> SubmitAsync(SubmitResultRequest request, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var quiz = await _quizRepository.GetWithQuestionsAsync(request.QuizId
                , cancellationToken
                , _quizPermissions.GetReadFilter())
                ?? throw new NotFoundException("Quiz not found.");

            var answers = (request.ResultAnswers ?? []).Select(answer => (answer.QuestionId, answer.AnswerId));
            var result = Result.Submit(quiz, userId, request.TimeTaken, answers, _timeProvider.GetUtcNow().UtcDateTime);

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
