using Microsoft.EntityFrameworkCore;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Abstractions.Messaging;
using QuizMate.Application.Analytics.Jobs;
using QuizMate.Application.Analytics.Queries.Analytics;
using QuizMate.Contracts.Analytics.Requests;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Grading;

namespace QuizMate.Application.Analytics.Commands.SmartPractice
{
    public record CheckMistakeCommand(CheckMistakeRequest Request) : ICommand<bool>;

    internal sealed class CheckMistakeCommandHandler(IAnalyticsQueryService analytics,
        IMistakeEntryRepository mistakes, ICurrentUser user, TimeProvider clock, IBackgroundJobManager? jobs = null)
        : ICommandHandler<CheckMistakeCommand, bool>
    {
        public async Task<bool> HandleAsync(CheckMistakeCommand command, CancellationToken cancellationToken)
        {
            var request = command.Request;
            var answer = request.Answer;
            var studentId = user.Id;
            // Reapply release, ownership, classroom targeting and publication checks on every answer.
            var page = await analytics.ListMyMistakesAsync(new() { IncludeResolved = true },
                cancellationToken, request.EntryId);
            var item = page.Items.SingleOrDefault();
            if (item?.PracticeQuestion == null || item.QuestionId != answer.QuestionId ||
                item.WrongCount != request.WrongCount)
                throw new NotFoundException("Practice question unavailable.");

            var entry = await mistakes.GetQuery(row => row.Id == request.EntryId && row.StudentId == studentId &&
                    row.WrongCount == request.WrongCount)
                .AsNoTracking().Include(row => row.Question).ThenInclude(question => question.Answers)
                .SingleOrDefaultAsync(cancellationToken) ?? throw new NotFoundException("Practice question unavailable.");
            var correct = entry.CheckPracticeAnswer(new SubmittedAnswerInput(answer.QuestionId,
                answer.AnswerId, answer.SelectedAnswerIds, answer.TextAnswer,
                answer.MatchingPairs?.Select(pair => new MatchingPairInput(pair.AnswerId, pair.MatchedText)).ToList(),
                answer.OrderedAnswerIds));
            if (correct && !entry.IsResolved)
            {
                if (jobs == null)
                    await mistakes.ResolvePracticeAsync(studentId, entry.Id, entry.WrongCount,
                        clock.GetUtcNow().UtcDateTime, cancellationToken);
                else
                    jobs.Enqueue<ResolvePracticeJob>(job => job.ExecuteAsync(studentId, request.EntryId,
                        request.WrongCount, CancellationToken.None));
            }
            return correct;
        }
    }
}
