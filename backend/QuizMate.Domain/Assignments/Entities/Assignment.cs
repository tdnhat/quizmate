using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Results.Entities;

namespace QuizMate.Domain.Assignments.Entities
{
    public partial class Assignment : FullAuditEntity, IAggregateRoot
    {
        public const int TitleMaxLength = 200;
        public const int InstructionsMaxLength = 2000;

        protected Assignment()
        {
        }

        public int ClassroomId { get; private set; }
        public int QuizId { get; private set; }
        public int PublishedId { get; private set; }
        public int CreatedById { get; private set; }
        public string Title { get; private set; } = string.Empty;
        public string? Instructions { get; private set; }
        public AssignmentTargetType TargetType { get; private set; } = AssignmentTargetType.WholeClass;
        public int? TargetGroupId { get; private set; }
        public List<int> TargetStudentIds { get; private set; } = [];
        public AssignmentMode Mode { get; private set; } = AssignmentMode.Practice;
        public AssignmentStatus Status { get; private set; } = AssignmentStatus.Published;
        public DateTime? StartAt { get; private set; }
        public DateTime? DueAt { get; private set; }
        public int? MaxAttempts { get; private set; }
        public bool ShuffleQuestions { get; private set; }
        public bool ShuffleAnswers { get; private set; }
        public bool ShowCorrectAnswersAfterDue { get; private set; } = true;

        public virtual Classroom Classroom { get; protected set; } = null!;
        public virtual Quiz Quiz { get; protected set; } = null!;
        public virtual Quiz Publication { get; protected set; } = null!;
        public virtual AppUser CreatedBy { get; protected set; } = null!;
        public virtual ClassroomGroup? TargetGroup { get; protected set; }
        public virtual List<Result> Results { get; protected set; } = [];
    }
}
