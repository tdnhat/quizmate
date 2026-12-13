using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Classrooms.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.QuizSessions.Entities
{
    public partial class QuizSession : AuditEntity, IAggregateRoot
    {
        public const int AnswerTimeGraceSeconds = 2;

        protected QuizSession()
        {
        }

        public int QuizId { get; private set; }
        public int PublishedId { get; private set; }
        public int HostId { get; private set; }
        public int? ClassroomId { get; private set; }
        public DateTime? StartedAt { get; private set; }
        public bool AnalyticsProcessed { get; private set; }
        public DateTime? EndedAt { get; private set; }
        public QuizSessionStatus Status { get; private set; } = QuizSessionStatus.Waiting;
        public string JoinCode { get; private set; } = string.Empty;
        public int CurrentQuestionIndex { get; private set; } = -1;
        public DateTime? CurrentQuestionStartedAt { get; private set; }

        public virtual Quiz Quiz { get; protected set; } = null!;
        public virtual Quiz Publication { get; protected set; } = null!;
        public virtual AppUser Host { get; protected set; } = null!;
        public virtual Classroom? Classroom { get; protected set; }
        public virtual List<QuizSessionParticipant> Participants { get; protected set; } = [];
    }
}
