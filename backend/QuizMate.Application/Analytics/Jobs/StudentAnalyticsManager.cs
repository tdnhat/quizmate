using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.QuizSessions.Repositories;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Analytics.Jobs
{
    internal sealed class StudentAnalyticsManager : IStudentAnalyticsManager
    {
        private readonly IResultRepository resultRepo;
        private readonly IQuizSessionRepository quizSessionRepo;
        private readonly IStudentTopicMasteryRepository studentTopicMasteryRepo;
        private readonly IMistakeEntryRepository mistakeEntryRepo;
        private readonly IParentStudentLinkRepository parentStudentLinkRepo;
        private readonly IParentWeeklyDigestRepository parentWeeklyDigestRepo;
        private readonly IUnitOfWork _unitOfWork;
        private readonly TimeProvider _timeProvider;

        // One result or session can hold several answers for the same topic/level or question;
        // these caches keep rows staged earlier in the run visible, so they are updated instead of inserted twice.
        private readonly Dictionary<(int StudentId, int TopicId, CognitiveLevel Level), StudentTopicMastery?> _masteryCache = [];
        private readonly Dictionary<(int StudentId, int QuestionId), MistakeEntry?> _mistakeCache = [];

        public StudentAnalyticsManager(IResultRepository resultRepo
            , IQuizSessionRepository quizSessionRepo
            , IStudentTopicMasteryRepository studentTopicMasteryRepo
            , IMistakeEntryRepository mistakeEntryRepo
            , IParentStudentLinkRepository parentStudentLinkRepo
            , IParentWeeklyDigestRepository parentWeeklyDigestRepo
            , IUnitOfWork unitOfWork
            , TimeProvider timeProvider)
        {
            _resultRepo = resultRepo;
            _quizSessionRepo = quizSessionRepo;
            _studentTopicMasteryRepo = studentTopicMasteryRepo;
            _mistakeEntryRepo = mistakeEntryRepo;
            _parentStudentLinkRepo = parentStudentLinkRepo;
            _parentWeeklyDigestRepo = parentWeeklyDigestRepo;
            _unitOfWork = unitOfWork;
            _timeProvider = timeProvider;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public async Task UpdateFromLatestResultAsync(int quizId, int userId, CancellationToken cancellationToken)
        {
            ClearCaches();
            var latestResult = await _resultRepo.GetQuery(result =>
                    result.QuizId == quizId && result.UserId == userId)
                .OrderByDescending(result => result.AttemptedAt)
                .ThenByDescending(result => result.Id)
                .Include(result => result.Publication)
                .Include(result => result.ResultAnswers)
                    .ThenInclude(answer => answer.Question)
                .FirstOrDefaultAsync(cancellationToken);

            if (latestResult == null)
            {
                return;
            }

            var sourceWeight = latestResult.Source switch
            {
                ResultSource.Assignment => 1.0m,
                ResultSource.Solo => 0.9m,
                _ => 0.85m,
            };

            var subjectId = latestResult.Publication.SubjectId;
            var fallbackTopicId = latestResult.Publication.PrimaryTopicId;
            var now = latestResult.AttemptedAt;

            foreach (var resultAnswer in latestResult.ResultAnswers)
            {
                var question = resultAnswer.Question;
                var topicId = question.TopicId ?? fallbackTopicId;

                if (topicId.HasValue)
                {
                    await UpsertMasteryAsync(userId
                        , subjectId
                        , topicId.Value
                        , question.CognitiveLevel
                        , resultAnswer.IsCorrect
                        , sourceWeight
                        , now
                        , cancellationToken);
                }

                await UpsertMistakeAsync(userId
                    , latestResult.QuizId
                    , question.Id
                    , topicId
                    , question.CognitiveLevel
                    , resultAnswer.IsCorrect
                    , now
                    , cancellationToken);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task UpdateFromSessionAsync(int quizSessionId, CancellationToken cancellationToken)
        {
            ClearCaches();
            var session = await _quizSessionRepo.GetQuery(candidate => candidate.Id == quizSessionId)
                .Include(candidate => candidate.Publication)
                .Include(candidate => candidate.Participants)
                    .ThenInclude(participant => participant.Answers)
                        .ThenInclude(answer => answer.Question)
                .AsSplitQuery()
                .FirstOrDefaultAsync(cancellationToken);

            if (session == null)
            {
                return;
            }

            var subjectId = session.Publication.SubjectId;
            var fallbackTopicId = session.Publication.PrimaryTopicId;
            var now = session.EndedAt ?? Now;

            foreach (var participant in session.Participants)
            {
                if (!participant.UserId.HasValue)
                {
                    continue;
                }

                var studentId = participant.UserId.Value;
                foreach (var sessionAnswer in participant.Answers)
                {
                    var question = sessionAnswer.Question;
                    var topicId = question.TopicId ?? fallbackTopicId;

                    if (topicId.HasValue)
                    {
                        await UpsertMasteryAsync(studentId
                            , subjectId
                            , topicId.Value
                            , question.CognitiveLevel
                            , sessionAnswer.IsCorrect
                            , 0.75m
                            , now
                            , cancellationToken);
                    }

                    await UpsertMistakeAsync(studentId
                        , session.QuizId
                        , question.Id
                        , topicId
                        , question.CognitiveLevel
                        , sessionAnswer.IsCorrect
                        , now
                        , cancellationToken);
                }
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task GenerateWeeklyDigestsAsync(CancellationToken cancellationToken)
        {
            var weekEnd = Now.Date;
            var weekStart = weekEnd.AddDays(-7);

            var activeLinks = await _parentStudentLinkRepo.GetQuery(link =>
                    link.Status == ParentStudentLinkStatus.Active && link.StudentId != null)
                .AsNoTracking()
                .Select(link => new { link.ParentId, StudentId = link.StudentId!.Value })
                .ToListAsync(cancellationToken);

            foreach (var link in activeLinks)
            {
                if (await _parentWeeklyDigestRepo.ExistsForWeekAsync(link.ParentId, link.StudentId, weekStart, cancellationToken))
                {
                    continue;
                }

                var weekResults = await _resultRepo.GetQuery(result =>
                        result.UserId == link.StudentId
                        && result.AttemptedAt >= weekStart
                        && result.AttemptedAt < weekEnd)
                    .AsNoTracking()
                    .Select(result => new
                    {
                        result.TimeTaken,
                        result.Source,
                        result.Score,
                        result.MaxScore,
                    })
                    .ToListAsync(cancellationToken);

                var totalStudySeconds = weekResults.Sum(result => result.TimeTaken);
                var quizzesCompleted = weekResults.Count;
                var assignmentsCompleted = weekResults.Count(result => result.Source == ResultSource.Assignment);
                var avgPassRate = weekResults.Count > 0
                    ? weekResults.Average(result => result.MaxScore > 0 ? (result.Score / result.MaxScore) * 100m : 0m)
                    : 0m;

                var weakTopics = await _studentTopicMasteryRepo.GetQuery(mastery => mastery.StudentId == link.StudentId)
                    .AsNoTracking()
                    .OrderBy(mastery => mastery.MasteryScore)
                    .Take(3)
                    .Select(mastery => new
                    {
                        topicId = mastery.TopicId,
                        topicName = mastery.Topic.Name,
                        masteryScore = mastery.MasteryScore,
                    })
                    .ToListAsync(cancellationToken);

                var summaryJson = JsonSerializer.Serialize(new
                {
                    weakTopics,
                    generatedAtUtc = Now,
                });

                var digest = ParentWeeklyDigest.Create(link.ParentId
                    , link.StudentId
                    , weekStart
                    , weekEnd
                    , totalStudySeconds
                    , quizzesCompleted
                    , assignmentsCompleted
                    , avgPassRate
                    , summaryJson);

                _parentWeeklyDigestRepo.Add(digest);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private void ClearCaches()
        {
            _masteryCache.Clear();
            _mistakeCache.Clear();
        }

        private async Task UpsertMasteryAsync(int studentId
            , int subjectId
            , int topicId
            , CognitiveLevel cognitiveLevel
            , bool isCorrect
            , decimal sourceWeight
            , DateTime now
            , CancellationToken cancellationToken)
        {
            var key = (studentId, topicId, cognitiveLevel);
            if (!_masteryCache.TryGetValue(key, out var existing))
            {
                existing = await _studentTopicMasteryRepo.FindAsync(studentId, topicId, cognitiveLevel, cancellationToken);
            }

            if (existing == null)
            {
                var created = StudentTopicMastery.Create(
                    studentId, subjectId, topicId, cognitiveLevel, isCorrect, sourceWeight, now);
                _studentTopicMasteryRepo.Add(created);
                _masteryCache[key] = created;
            }
            else
            {
                existing.RecordAttempt(isCorrect, sourceWeight, now);
                _masteryCache[key] = existing;
            }
        }

        private async Task UpsertMistakeAsync(int studentId
            , int quizId
            , int questionId
            , int? topicId
            , CognitiveLevel cognitiveLevel
            , bool isCorrect
            , DateTime now
            , CancellationToken cancellationToken)
        {
            var key = (studentId, questionId);
            if (!_mistakeCache.TryGetValue(key, out var existing))
            {
                existing = await _mistakeEntryRepo.FindAsync(studentId, questionId, cancellationToken);
                _mistakeCache[key] = existing;
            }

            if (isCorrect)
            {
                existing?.RecordCorrect(now);
                return;
            }

            if (existing == null)
            {
                var created = MistakeEntry.Create(studentId, quizId, questionId, topicId, cognitiveLevel, now);
                _mistakeEntryRepo.Add(created);
                _mistakeCache[key] = created;
            }
            else
            {
                existing.RecordWrong(now);
            }
        }
    }
}
