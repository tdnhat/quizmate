using System.Linq.Expressions;
using QuizMate.Domain.Assignments.Entities;

namespace QuizMate.Contracts.Assignments.Responses
{
    public sealed class AssignmentResponse
    {
        public int Id { get; set; }
        public int ClassroomId { get; set; }
        public string ClassroomName { get; set; } = string.Empty;
        public int QuizId { get; set; }
        public int PublishedId { get; set; }
        public string QuizTitle { get; set; } = string.Empty;
        public int CreatedById { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Instructions { get; set; }
        public string TargetType { get; set; } = string.Empty;
        public int? TargetGroupId { get; set; }
        public string? TargetGroupName { get; set; }
        public List<int> TargetStudentIds { get; set; } = [];
        public string Mode { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime? StartAt { get; set; }
        public DateTime? DueAt { get; set; }
        public int? MaxAttempts { get; set; }
        public bool ShuffleQuestions { get; set; }
        public bool ShuffleAnswers { get; set; }
        public bool ShowCorrectAnswersAfterDue { get; set; }
        public int MyAttemptCount { get; set; }
        public int? MyLatestResultId { get; set; }
        public bool CanManage { get; set; }
        public int SubmissionCount { get; set; }
        public DateTime CreatedAt { get; set; }

        public static Expression<Func<Assignment, AssignmentResponse>> GetSelection(int callerId, bool isAdmin) =>
            assignment => new AssignmentResponse
            {
                Id = assignment.Id,
                ClassroomId = assignment.ClassroomId,
                ClassroomName = assignment.Classroom.Name,
                QuizId = assignment.QuizId,
                PublishedId = assignment.PublishedId,
                QuizTitle = assignment.Publication.Title,
                CreatedById = assignment.CreatedById,
                Title = assignment.Title,
                Instructions = assignment.Instructions,
                TargetType = assignment.TargetType.ToString(),
                TargetGroupId = assignment.TargetGroupId,
                TargetGroupName = assignment.TargetGroup != null ? assignment.TargetGroup.Name : null,
                TargetStudentIds = assignment.TargetStudentIds,
                Mode = assignment.Mode.ToString(),
                Status = assignment.Status.ToString(),
                StartAt = assignment.StartAt,
                DueAt = assignment.DueAt,
                MaxAttempts = assignment.MaxAttempts,
                ShuffleQuestions = assignment.ShuffleQuestions,
                ShuffleAnswers = assignment.ShuffleAnswers,
                ShowCorrectAnswersAfterDue = assignment.ShowCorrectAnswersAfterDue,
                MyAttemptCount = assignment.Results.Count(result => result.UserId == callerId),
                MyLatestResultId = assignment.Results.Where(result => result.UserId == callerId)
                    .OrderByDescending(result => result.AttemptedAt)
                    .ThenByDescending(result => result.Id)
                    .Select(result => (int?)result.Id)
                    .FirstOrDefault(),
                CanManage = isAdmin || assignment.Classroom.TeacherId == callerId,
                SubmissionCount = assignment.Results.Count,
                CreatedAt = assignment.CreatedAt,
            };
    }

    public sealed class AssignmentSubmissionSummaryResponse
    {
        public int? BestResultId { get; set; }
        public bool? IsPassed { get; set; }
        public int StudentId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public int AttemptCount { get; set; }
        public decimal? BestScore { get; set; }
        public decimal? MaxScore { get; set; }
        public double? BestPassRate { get; set; }
        public DateTime? LastSubmittedAt { get; set; }
        public bool IsLate { get; set; }
        public string SubmissionStatus { get; set; } = "NotStarted";
    }

    public sealed class ClassroomGradebookResponse
    {
        public int ClassroomId { get; set; }
        public List<GradebookAssignmentColumn> Assignments { get; set; } = [];
        public List<GradebookStudentRow> Students { get; set; } = [];
    }

    public sealed class GradebookAssignmentColumn
    {
        public int AssignmentId { get; set; }
        public string Title { get; set; } = string.Empty;
        public DateTime? DueAt { get; set; }
        public string Mode { get; set; } = string.Empty;
    }

    public sealed class GradebookStudentRow
    {
        public int StudentId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public List<GradebookCell> Cells { get; set; } = [];
    }

    public sealed class GradebookCell
    {
        public int AssignmentId { get; set; }
        public int AttemptCount { get; set; }
        public decimal? BestScore { get; set; }
        public decimal? MaxScore { get; set; }
        public double? BestPassRate { get; set; }
        public string SubmissionStatus { get; set; } = "NotStarted";
    }
}
