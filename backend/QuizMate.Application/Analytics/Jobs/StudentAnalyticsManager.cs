using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.Account.Repositories;
using QuizMate.Domain.Analytics.Entities;
using QuizMate.Domain.Analytics.Repositories;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.QuizSessions.Repositories;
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
        private readonly IUnitOfWork _unitOfWork;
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
            var latestResult = await _resultRepo.FindLatestWithAnswersAsync(quizId, userId, cancellationToken);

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

            var questions = latestResult.ResultAnswers.Select(answer => answer.Question).ToList();
            await PreloadAsync([userId], questions, fallbackTopicId, cancellationToken);

            foreach (var resultAnswer in latestResult.ResultAnswers)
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
                    , latestResult.QuizId
                    , question.Id
                    , topicId
                    , question.CognitiveLevel
                    , resultAnswer.IsCorrect
                    , now);
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        public async Task UpdateFromSessionAsync(int quizSessionId, CancellationToken cancellationToken)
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
                , students.SelectMany(participant => participant.Answers).Select(answer => answer.Question).ToList()
                , fallbackTopicId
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
                            , 0.75m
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
            var weekEnd = Now.Date;
            var weekStart = weekEnd.AddDays(-7);

            var activeLinks = await _parentStudentLinkRepo.GetAllActiveWithStudentsQuery()
                .AsNoTracking()
                .OrderBy(link => link.ParentId)
                .ThenBy(link => link.StudentId)
                .Select(link => new { link.ParentId, StudentId = link.StudentId!.Value })
                .ToListAsync(cancellationToken);

            // Three queries per chunk, whatever the number of links in it.
            foreach (var chunk in activeLinks.Chunk(DigestChunkSize))
            {
                var parentIds = chunk.Select(link => link.ParentId).Distinct().ToList();
                var studentIds = chunk.Select(link => link.StudentId).Distinct().ToList();

                var existingPairs = await _parentWeeklyDigestRepo.GetExistingPairsForWeekAsync(weekStart, parentIds, cancellationToken);

                var resultsByStudent = (await _resultRepo.GetByStudentsInPeriodQuery(studentIds, weekStart, weekEnd)
                        .AsNoTracking()
                        .Select(result => new
                        {
                            result.UserId,
                            result.TimeTaken,
                            result.Source,
                            result.Score,
                            result.MaxScore,
                        })
                        .ToListAsync(cancellationToken))
                    .ToLookup(result => result.UserId);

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

                foreach (var link in chunk)
                {
                    if (existingPairs.Contains((link.ParentId, link.StudentId)))
                    {
                        continue;
                    }

                    var weekResults = resultsByStudent[link.StudentId].ToList();
                    var totalStudySeconds = weekResults.Sum(result => result.TimeTaken);
                    var quizzesCompleted = weekResults.Count;
                    var assignmentsCompleted = weekResults.Count(result => result.Source == ResultSource.Assignment);
                    var avgPassRate = weekResults.Count > 0
                        ? weekResults.Average(result => result.MaxScore > 0 ? (result.Score / result.MaxScore) * 100m : 0m)
                        : 0m;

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
            }

            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }

        private void ClearCaches()
        {
            _masteryCache.Clear();
            _mistakeCache.Clear();
        }

        private async Task PreloadAsync(IReadOnlyCollection<int> studentIds
            , IReadOnlyCollection<Question> questions
            , int? fallbackTopicId
            , CancellationToken cancellationToken)
        {
            if (studentIds.Count == 0 || questions.Count == 0)
            {
                return;
            }

            var topicIds = questions
                .Select(question => question.TopicId ?? fallbackTopicId)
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

            var questionIds = questions.Select(question => question.Id).Distinct().ToList();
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
