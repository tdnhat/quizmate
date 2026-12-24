using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Assignments;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Assignments.Repositories;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.AiChat.Services;

internal sealed class StudyTutorContextGuard : IStudyTutorContextGuard
{
    private const string ExamAnswersHiddenMessage = "Answers for this exam are not yet revealed.";

    private readonly IResultRepository _resultRepo;
    private readonly IMistakeEntryRepository _mistakeEntryRepo;
    private readonly IAssignmentRepository _assignmentRepo;
    private readonly IUnrevealedExamProvider _unrevealedExamProvider;
    private readonly TimeProvider _timeProvider;

    public StudyTutorContextGuard(
        IResultRepository resultRepo,
        IMistakeEntryRepository mistakeEntryRepo,
        IAssignmentRepository assignmentRepo,
        IUnrevealedExamProvider unrevealedExamProvider,
        TimeProvider timeProvider)
    {
        _resultRepo = resultRepo;
        _mistakeEntryRepo = mistakeEntryRepo;
        _assignmentRepo = assignmentRepo;
        _unrevealedExamProvider = unrevealedExamProvider;
        _timeProvider = timeProvider;
    }

    public async Task EnsureCanAccessAsync(
        int userId,
        bool isAdmin,
        int? resultId,
        int? mistakeEntryId,
        CancellationToken cancellationToken)
    {
        if (!resultId.HasValue && !mistakeEntryId.HasValue)
        {
            return;
        }

        var now = _timeProvider.GetUtcNow();
        var nowUtc = now.UtcDateTime;
        List<int>? hiddenQuizIds = null;

        if (resultId is int targetResultId)
        {
            var result = await _resultRepo.GetQuery(item => item.Id == targetResultId)
                .AsNoTracking()
                .Select(item => new
                {
                    item.UserId,
                    item.QuizId,
                    item.AssignmentId,
                    item.Publication.ExamSettings,
                })
                .SingleOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException($"Result {targetResultId} was not found.");

            if (!isAdmin && result.UserId != userId)
            {
                throw new ForbiddenException("You can only ask the tutor about your own results.");
            }

            if (!isAdmin)
            {
                if (result.AssignmentId is int assignmentId)
                {
                    var assignment = await _assignmentRepo.GetQuery(item => item.Id == assignmentId)
                        .AsNoTracking()
                        .SingleOrDefaultAsync(cancellationToken);
                    if (assignment is null || !assignment.AreAnswersRevealed(nowUtc))
                    {
                        throw new ForbiddenException(ExamAnswersHiddenMessage);
                    }
                }
                else if (result.ExamSettings is { } policy && !policy.RevealAnswers(now))
                {
                    throw new ForbiddenException(ExamAnswersHiddenMessage);
                }

                hiddenQuizIds ??= await _unrevealedExamProvider.GetQuizIdsAsync(userId, cancellationToken);
                if (hiddenQuizIds.Contains(result.QuizId))
                {
                    throw new ForbiddenException(ExamAnswersHiddenMessage);
                }
            }
        }

        if (mistakeEntryId is int targetMistakeId)
        {
            var entry = await _mistakeEntryRepo.GetQuery(item => item.Id == targetMistakeId)
                .AsNoTracking()
                .Select(item => new
                {
                    item.StudentId,
                    item.QuizId,
                    QuestionQuizId = item.Question.QuizId,
                })
                .SingleOrDefaultAsync(cancellationToken)
                ?? throw new NotFoundException($"Mistake entry {targetMistakeId} was not found.");

            if (!isAdmin && entry.StudentId != userId)
            {
                throw new ForbiddenException("You can only ask the tutor about your own mistakes.");
            }

            if (!isAdmin)
            {
                hiddenQuizIds ??= await _unrevealedExamProvider.GetQuizIdsAsync(userId, cancellationToken);
                if (hiddenQuizIds.Contains(entry.QuizId))
                {
                    throw new ForbiddenException(ExamAnswersHiddenMessage);
                }

                var soloPolicies = await _resultRepo.GetQuery(item =>
                        item.UserId == userId
                        && !item.AssignmentId.HasValue
                        && item.PublishedId == entry.QuestionQuizId
                        && item.Publication.ExamSettings != null)
                    .AsNoTracking()
                    .Select(item => item.Publication.ExamSettings)
                    .Distinct()
                    .ToListAsync(cancellationToken);

                if (soloPolicies.Any(policy => policy is not null && !policy.RevealAnswers(now)))
                {
                    throw new ForbiddenException(ExamAnswersHiddenMessage);
                }
            }
        }
    }
}
