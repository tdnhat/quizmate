using QuizMate.Application.Abstractions.Realtime;
using static QuizMate.Domain.Enums.WebSocketEnum;
using System.Text.Json;
using QuizMate.Application.Abstractions.Jobs;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Analytics.Metrics;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.QuizSessions.Repositories;
using QuizMate.Domain.Results.Entities;
using QuizMate.Domain.Results.Repositories;

namespace QuizMate.Application.Analytics.Jobs
{
    internal sealed class StudentAnalyticsManager : IStudentAnalyticsManager
    {
        private readonly IResultRepository _resultRepo;
        private readonly IQuizSessionRepository _quizSessionRepo;
        private readonly IStudentTopicMasteryRepository _studentTopicMasteryRepo;
        private readonly IMistakeEntryRepository _mistakeEntryRepo;
        private readonly IParentStudentLinkRepository _parentStudentLinkRepo;
        private readonly IParentWeeklyDigestRepository _parentWeeklyDigestRepo;
        private readonly IAccountRealtimePusher _accountRealtimePusher;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IBackgroundJobManager? _backgroundJobManager;
        private readonly TimeProvider _timeProvider;

        private const int DigestChunkSize = 500;
        private const int DigestWeakTopicCount = 3;

        // Each run preloads the rows it may touch, so a missing key means no row exists yet.
        // Rows created during the run are added too, so a second answer updates them instead of inserting twice.
        private readonly Dictionary<(int StudentId, int TopicId, CognitiveLevel Level), StudentTopicMastery> _masteryCache = [];
        private readonly Dictionary<(int StudentId, int QuestionId), MistakeEntry> _mistakeCache = [];

        public StudentAnalyticsManager(IResultRepository resultRepo
            , IQuizSessionRepository quizSessionRepo
            , IStudentTopicMasteryRepository studentTopicMasteryRepo
            , IMistakeEntryRepository mistakeEntryRepo
            , IParentStudentLinkRepository parentStudentLinkRepo
            , IParentWeeklyDigestRepository parentWeeklyDigestRepo
            , IAccountRealtimePusher accountRealtimePusher
            , IUnitOfWork unitOfWork
            , TimeProvider timeProvider
            , IBackgroundJobManager? backgroundJobManager = null)
        {
            _resultRepo = resultRepo;
            _quizSessionRepo = quizSessionRepo;
            _studentTopicMasteryRepo = studentTopicMasteryRepo;
            _mistakeEntryRepo = mistakeEntryRepo;
            _parentStudentLinkRepo = parentStudentLinkRepo;
            _parentWeeklyDigestRepo = parentWeeklyDigestRepo;
            _accountRealtimePusher = accountRealtimePusher;
            _unitOfWork = unitOfWork;
            _backgroundJobManager = backgroundJobManager;
            _timeProvider = timeProvider;
        }

        private DateTime Now => _timeProvider.GetUtcNow().UtcDateTime;

        public Task UpdateThroughResultAsync(int resultId, int userId, CancellationToken cancellationToken) =>
            _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                ClearCaches();
                var pending = await _resultRepo.LockAndListPendingAnalyticsAsync(resultId, userId, token);
                if (pending.Count == 0)
                {
                    return;
                }

                var questions = pending.SelectMany(result => result.ResultAnswers
                    .Select(answer => (answer.Question, result.Publication.PrimaryTopicId))).ToList();
                await PreloadAsync([userId], questions, token);
                foreach (var result in pending)
                {
                    ApplyResult(result);
                    result.MarkAnalyticsProcessed();
                }
                await _unitOfWork.SaveChangesAsync(token);
            }, cancellationToken: cancellationToken);

        private void ApplyResult(Result result)
        {
            var userId = result.UserId;
            var sourceWeight = MasterySourceWeight.For(result.Source);

            var subjectId = result.Publication.SubjectId;
            var fallbackTopicId = result.Publication.PrimaryTopicId;
            var now = result.AttemptedAt;

            foreach (var resultAnswer in result.ResultAnswers)
            {
                var question = resultAnswer.Question;
                var topicId = question.TopicId ?? fallbackTopicId;

                if (topicId.HasValue)
                {
                    UpsertMastery(userId
                        , subjectId
                        , topicId.Value
                        , question.CognitiveLevel
                        , resultAnswer.IsCorrect
                        , sourceWeight
                        , now);
                }

                UpsertMistake(userId
                    , result.QuizId
                    , question.Id
                    , topicId
                    , question.CognitiveLevel
                    , resultAnswer.IsCorrect
                    , now);
            }
        }

        public Task UpdateFromSessionAsync(int quizSessionId, CancellationToken cancellationToken) =>
            _unitOfWork.ExecuteTransactionAsync(async token =>
            {
                // The conditional update and the aggregates must commit or roll back together.
                if (await _quizSessionRepo.ClaimPendingAnalyticsAsync(quizSessionId, token) == 1)
                {
                    await ApplySessionAsync(quizSessionId, cancellationToken: token);
                }
            }, cancellationToken: cancellationToken);

        private async Task ApplySessionAsync(int quizSessionId, CancellationToken cancellationToken)
        {
            ClearCaches();
            var session = await _quizSessionRepo.FindWithQuestionsAndAnswersAsync(quizSessionId, cancellationToken);

            if (session == null)
            {
                return;
            }

            var subjectId = session.Publication.SubjectId;
            var fallbackTopicId = session.Publication.PrimaryTopicId;
            var now = session.EndedAt ?? Now;

            var students = session.Participants.Where(participant => participant.UserId.HasValue).ToList();
            await PreloadAsync(students.Select(participant => participant.UserId!.Value).ToList()
                , students.SelectMany(participant => participant.Answers)
                    .Select(answer => (answer.Question, fallbackTopicId)).ToList()
                , cancellationToken);

            foreach (var participant in students)
            {
                var studentId = participant.UserId!.Value;
                foreach (var sessionAnswer in participant.Answers)
                {
                    var question = sessionAnswer.Question;
                    var topicId = question.TopicId ?? fallbackTopicId;

                    if (topicId.HasValue)
                    {
                        UpsertMastery(studentId
                            , subjectId
                            , topicId.Value
                            , question.CognitiveLevel
                            , sessionAnswer.IsCorrect
                            , MasterySourceWeight.LiveSession
                            , now);
                    }

                    UpsertMistake(studentId
                        , session.QuizId
                        , question.Id
                        , topicId
                        , question.CognitiveLevel
                        , sessionAnswer.IsCorrect
                        , now);
                }
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task GenerateWeeklyDigestsAsync(CancellationToken cancellationToken)
        {
            var (weekStart, weekEnd) = ParentWeeklyDigest.CompletedWeekBefore(Now);
            var lastLinkId = 0;
            var sendSlot = 0;

            // Links are read in pages by ID and each page commits on its own, so a retry resumes
            // from the pairs that already have a digest instead of rebuilding the week.
            while (true)
            {
                var chunk = await _parentStudentLinkRepo.GetAllActiveWithStudentsQuery()
                    .AsNoTracking()
                    .Where(link => link.Id > lastLinkId)
                    .OrderBy(link => link.Id)
                    .Take(DigestChunkSize)
                    .Select(link => new DigestPair(link.Id, link.ParentId, link.StudentId!.Value))
                    .ToListAsync(cancellationToken);
                if (chunk.Count == 0)
                {
                    break;
                }

                lastLinkId = chunk[^1].LinkId;
                var created = await CreateDigestsAsync(chunk, weekStart, weekEnd, cancellationToken);
                await _accountRealtimePusher.NotifyAsync(created.Select(digest => digest.ParentId).Distinct()
                    , MessageContentType.WeeklyDigestReady);
                sendSlot = await ScheduleDeliveriesAsync(chunk, weekStart, sendSlot, cancellationToken);
            }
        }

        /// <summary>Adds and saves the missing digests of one page; three reads whatever the page size.</summary>
        private async Task<List<ParentWeeklyDigest>> CreateDigestsAsync(IReadOnlyCollection<DigestPair> chunk
            , DateTime weekStart
            , DateTime weekEnd
            , CancellationToken cancellationToken)
        {
            var parentIds = chunk.Select(link => link.ParentId).Distinct().ToList();
            var studentIds = chunk.Select(link => link.StudentId).Distinct().ToList();
            var existingPairs = await _parentWeeklyDigestRepo.GetExistingPairsForWeekAsync(weekStart, parentIds, cancellationToken);

            var attemptsByStudent = (await _resultRepo.GetByStudentsInPeriodQuery(studentIds, weekStart, weekEnd)
                    .AsNoTracking()
                    .Select(result => new
                    {
                        result.UserId,
                        Attempt = new StudyAttempt(result.TimeTaken, result.Source, result.Score, result.MaxScore),
                    })
                    .ToListAsync(cancellationToken))
                .ToLookup(result => result.UserId, result => result.Attempt);

            var weakTopicsByStudent = (await _studentTopicMasteryRepo.GetWeakestByStudentsQuery(studentIds, DigestWeakTopicCount)
                    .AsNoTracking()
                    .Select(mastery => new
                    {
                        mastery.StudentId,
                        mastery.TopicId,
                        TopicName = mastery.Topic.Name,
                        mastery.MasteryScore,
                        mastery.Id,
                    })
                    .ToListAsync(cancellationToken))
                .ToLookup(mastery => mastery.StudentId);

            var created = new List<ParentWeeklyDigest>();
            foreach (var link in chunk.Where(link => !existingPairs.Contains((link.ParentId, link.StudentId))))
            {
                var activity = StudyActivity.Summarize(attemptsByStudent[link.StudentId].ToList());
                var weakTopics = weakTopicsByStudent[link.StudentId]
                    .OrderBy(mastery => mastery.MasteryScore)
                    .ThenBy(mastery => mastery.Id)
                    .Select(mastery => new
                    {
                        topicId = mastery.TopicId,
                        topicName = mastery.TopicName,
                        masteryScore = mastery.MasteryScore,
                    })
                    .ToList();

                var digest = ParentWeeklyDigest.Create(link.ParentId
                    , link.StudentId
                    , weekStart
                    , weekEnd
                    , activity.StudySeconds
                    , activity.QuizzesCompleted
                    , activity.AssignmentsCompleted
                    , activity.AveragePassRate
                    , JsonSerializer.Serialize(new { weakTopics, generatedAtUtc = Now }));
                _parentWeeklyDigestRepo.Add(digest);
                created.Add(digest);
            }

            if (created.Count > 0)
            {
                await _unitOfWork.SaveChangesAsync(cancellationToken);
            }

            return created;
        }

        /// <summary>
        /// Schedules an email for each digest of the page that shows activity and has no delivery attempt yet,
        /// so a retry after a crash sends only what is missing. Returns the next free send slot.
        /// </summary>
        private async Task<int> ScheduleDeliveriesAsync(IReadOnlyCollection<DigestPair> chunk
            , DateTime weekStart
            , int sendSlot
            , CancellationToken cancellationToken)
        {
            if (_backgroundJobManager == null)
            {
                return sendSlot;
            }

            var pairs = chunk.Select(link => (link.ParentId, link.StudentId)).ToHashSet();
            var undelivered = await _parentWeeklyDigestRepo.GetUndeliveredWithActivityAsync(weekStart
                , pairs.Select(pair => pair.ParentId).Distinct().ToList()
                , pairs.Select(pair => pair.StudentId).Distinct().ToList()
                , cancellationToken);

            // One send per second stays under the email provider's rate limit without a shared lock.
            foreach (var digest in undelivered.Where(digest => pairs.Contains((digest.ParentId, digest.StudentId))))
            {
                var digestId = digest.Id;
                _backgroundJobManager.Schedule<SendWeeklyDigestJob>(
                    job => job.ExecuteAsync(digestId, CancellationToken.None)
                    , TimeSpan.FromSeconds(sendSlot++));
            }

            return sendSlot;
        }

        private sealed record DigestPair(int LinkId, int ParentId, int StudentId);

        private void ClearCaches()
        {
            _masteryCache.Clear();
            _mistakeCache.Clear();
        }

        private async Task PreloadAsync(IReadOnlyCollection<int> studentIds
            , IReadOnlyCollection<(Question Question, int? FallbackTopicId)> questions
            , CancellationToken cancellationToken)
        {
            if (studentIds.Count == 0 || questions.Count == 0)
            {
                return;
            }

            var topicIds = questions
                .Select(item => item.Question.TopicId ?? item.FallbackTopicId)
                .OfType<int>()
                .Distinct()
                .ToList();
            if (topicIds.Count > 0)
            {
                var masteries = await _studentTopicMasteryRepo.GetForBatchAsync(studentIds, topicIds, cancellationToken);
                foreach (var mastery in masteries)
                {
                    _masteryCache[(mastery.StudentId, mastery.TopicId, mastery.CognitiveLevel)] = mastery;
                }
            }

            var questionIds = questions.Select(item => item.Question.Id).Distinct().ToList();
            var mistakes = await _mistakeEntryRepo.GetForBatchAsync(studentIds, questionIds, cancellationToken);
            foreach (var mistake in mistakes)
            {
                _mistakeCache[(mistake.StudentId, mistake.QuestionId)] = mistake;
            }
        }

        private void UpsertMastery(int studentId
            , int subjectId
            , int topicId
            , CognitiveLevel cognitiveLevel
            , bool isCorrect
            , decimal sourceWeight
            , DateTime now)
        {
            var key = (studentId, topicId, cognitiveLevel);
            if (_masteryCache.TryGetValue(key, out var existing))
            {
                existing.RecordAttempt(isCorrect, sourceWeight, now);
                return;
            }

            var created = StudentTopicMastery.Create(
                studentId, subjectId, topicId, cognitiveLevel, isCorrect, sourceWeight, now);
            _studentTopicMasteryRepo.Add(created);
            _masteryCache[key] = created;
        }

        private void UpsertMistake(int studentId
            , int quizId
            , int questionId
            , int? topicId
            , CognitiveLevel cognitiveLevel
            , bool isCorrect
            , DateTime now)
        {
            var key = (studentId, questionId);
            _mistakeCache.TryGetValue(key, out var existing);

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
