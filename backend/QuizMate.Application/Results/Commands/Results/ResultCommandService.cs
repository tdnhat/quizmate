using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Quizzes;
using QuizMate.Contracts.Results.Requests;
using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Repositories;
using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Results.Grading;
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

        public async Task<int> SubmitAsync(SubmitResultRequest request, CancellationToken cancellationToken)
        {
            var userId = _currentUser.Id;
            var quiz = await _quizPermissions.GetReadableQuery()
                    .Where(candidate => candidate.Id == request.QuizId)
                    .Select(candidate => new { candidate.Id, candidate.PublishedId })
                    .FirstOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException("Quiz not found.");

            // An attempt started before a republish is graded against the copy it was taken from.
            var publishedId = request.PublishedId ?? quiz.PublishedId
                ?? throw new BadRequestException("Only published quizzes can be submitted.");
            var publication = await _quizRepository.FindPublishedCopyAsync(quiz.Id, publishedId, cancellationToken)
                ?? throw new BadRequestException("The quiz version was not found.");

            var answers = (request.ResultAnswers ?? [])
                .Select(answer => new SubmittedAnswerInput(
                    answer.QuestionId,
                    answer.AnswerId,
                    answer.SelectedAnswerIds,
                    answer.TextAnswer,
                    answer.MatchingPairs?
                        .Select(pair => new MatchingPairInput(pair.AnswerId, pair.MatchedText))
                        .ToList(),
                    answer.OrderedAnswerIds));

            var result = Result.Submit(quiz.Id
                , publication
                , userId
                , request.TimeTaken
                , answers
                , _timeProvider.GetUtcNow().UtcDateTime
                , request.Source
                , request.AssignmentId);

            _resultRepository.Add(result);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            return result.Id;
        }
    }
}
