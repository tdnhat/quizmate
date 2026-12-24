using System.Linq.Expressions;
using QuizMate.Domain.Analytics.Entities;

namespace QuizMate.Contracts.Analytics.Responses
{
    public sealed class TopicMasteryItemResponse
    {
        public int SubjectId { get; set; }
        public string SubjectName { get; set; } = string.Empty;
        public int TopicId { get; set; }
        public string TopicName { get; set; } = string.Empty;
        public string CognitiveLevel { get; set; } = string.Empty;
        public int TotalAttempted { get; set; }
        public int TotalCorrect { get; set; }
        public decimal MasteryScore { get; set; }
        public DateTime LastPracticedAt { get; set; }

        public static Expression<Func<StudentTopicMastery, TopicMasteryItemResponse>> GetSelection() =>
            mastery => new TopicMasteryItemResponse
            {
                SubjectId = mastery.SubjectId,
                SubjectName = mastery.Subject.Name,
                TopicId = mastery.TopicId,
                TopicName = mastery.Topic.Name,
                CognitiveLevel = mastery.CognitiveLevel.ToString(),
                TotalAttempted = mastery.TotalAttempted,
                TotalCorrect = mastery.TotalCorrect,
                MasteryScore = mastery.MasteryScore,
                LastPracticedAt = mastery.LastPracticedAt,
            };
    }

    public sealed record LearningProgressResponse(int TotalXp, int StreakDays, int QuizzesToday,
        int DailyLimit, int[] DailyGoals, DateTimeOffset ResetsAt);

    public sealed class StudentSkillMapResponse
    {
        public int StudentId { get; set; }
        public bool HasAttempts { get; set; }
        public bool HasPendingAnalytics { get; set; }
        public decimal OverallMastery { get; set; }
        public List<TopicMasteryItemResponse> Strengths { get; set; } = [];
        public List<TopicMasteryItemResponse> Weaknesses { get; set; } = [];
        public List<TopicMasteryItemResponse> Items { get; set; } = [];
    }

    public sealed class MistakeEntryResponse
    {
        public QuizMate.Contracts.Quizzes.Responses.TakeQuizQuestionResponse? PracticeQuestion { get; set; }
        public bool CanOpenQuiz { get; set; }
        public int? ReviewResultId { get; set; }
        public int Id { get; set; }
        public int QuizId { get; set; }
        public int QuestionId { get; set; }
        public string QuestionText { get; set; } = string.Empty;
        public int? TopicId { get; set; }
        public string? TopicName { get; set; }
        public string CognitiveLevel { get; set; } = string.Empty;
        public int WrongCount { get; set; }
        public bool IsResolved { get; set; }
        public DateTime LastWrongAt { get; set; }
        public DateTime? ResolvedAt { get; set; }

        public static Expression<Func<MistakeEntry, MistakeEntryResponse>> GetSelection() =>
            entry => new MistakeEntryResponse
            {
                Id = entry.Id,
                QuizId = entry.QuizId,
                QuestionId = entry.QuestionId,
                QuestionText = entry.Question.Text,
                TopicId = entry.TopicId,
                TopicName = entry.Topic != null ? entry.Topic.Name : null,
                CognitiveLevel = entry.CognitiveLevel.ToString(),
                WrongCount = entry.WrongCount,
                IsResolved = entry.IsResolved,
                LastWrongAt = entry.LastWrongAt,
                ResolvedAt = entry.ResolvedAt,
            };
    }

    public sealed class ClassKnowledgeHeatmapResponse
    {
        public bool HasPendingAnalytics { get; set; }
        public int ClassroomId { get; set; }
        public List<HeatmapTopicColumn> Topics { get; set; } = [];
        public List<HeatmapStudentRow> Students { get; set; } = [];
        public List<HeatmapTopicColumn> WeakestTopics { get; set; } = [];
    }

    public sealed class HeatmapTopicColumn
    {
        public int TopicId { get; set; }
        public string TopicName { get; set; } = string.Empty;
        public decimal AverageMastery { get; set; }
    }

    public sealed class HeatmapStudentRow
    {
        public int StudentId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public List<HeatmapCell> Cells { get; set; } = [];
    }

    public sealed class HeatmapCell
    {
        public int TopicId { get; set; }
        public decimal? MasteryScore { get; set; }
        public int TotalAttempted { get; set; }
    }

    public sealed class ParentChildDashboardResponse
    {
        public int StudentId { get; set; }
        public string DisplayName { get; set; } = string.Empty;
        public int StudySecondsLast7Days { get; set; }
        public int QuizzesCompletedLast7Days { get; set; }
        public int AssignmentsCompletedLast7Days { get; set; }
        public int PendingAssignmentsCount { get; set; }
        public decimal AveragePassRateLast7Days { get; set; }
        public StudentSkillMapResponse SkillMap { get; set; } = new();
    }

    public sealed class ParentWeeklyDigestResponse
    {
        public int Id { get; set; }
        public int ParentId { get; set; }
        public int StudentId { get; set; }
        public string StudentDisplayName { get; set; } = string.Empty;
        public DateTime WeekStartUtc { get; set; }
        public DateTime WeekEndUtc { get; set; }
        public int TotalStudySeconds { get; set; }
        public int QuizzesCompleted { get; set; }
        public int AssignmentsCompleted { get; set; }
        public decimal AveragePassRate { get; set; }
        public string SummaryJson { get; set; } = "{}";
        public bool IsRead { get; set; }
        public DateTime CreatedAt { get; set; }

        public static Expression<Func<ParentWeeklyDigest, ParentWeeklyDigestResponse>> GetSelection() =>
            digest => new ParentWeeklyDigestResponse
            {
                Id = digest.Id,
                ParentId = digest.ParentId,
                StudentId = digest.StudentId,
                StudentDisplayName = digest.Student.DisplayName,
                WeekStartUtc = digest.WeekStartUtc,
                WeekEndUtc = digest.WeekEndUtc,
                TotalStudySeconds = digest.TotalStudySeconds,
                QuizzesCompleted = digest.QuizzesCompleted,
                AssignmentsCompleted = digest.AssignmentsCompleted,
                AveragePassRate = digest.AveragePassRate,
                SummaryJson = digest.SummaryJson,
                IsRead = digest.IsRead,
                CreatedAt = digest.CreatedAt,
            };
    }

    public sealed class RemedialAssignmentResponse
    {
        public int AssignmentId { get; set; }
        public int QuizId { get; set; }
        public List<int> TargetedStudentIds { get; set; } = [];
        public int QuestionCount { get; set; }
    }

    public sealed class SmartPracticeResponse
    {
        public int QuizId { get; set; }
        public int PublishedId { get; set; }
        public int QuestionCount { get; set; }
        public int FromMistakesCount { get; set; }
        public int FromQuestionBankCount { get; set; }
        public List<int> FocusTopicIds { get; set; } = [];
    }
}
