using QuizMate.Domain.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.QuizSessions.Entities
{
    /// <summary>A live, host-driven run of a quiz: Waiting -> Active -> Completed.</summary>
    public partial class QuizSession : AuditEntity, IAggregateRoot
    {
        public const string Waiting = "Waiting";
        public const string Active = "Active";
        public const string Completed = "Completed";

        protected QuizSession()
        {
        }

        public int QuizId { get; private set; }
        public int HostId { get; private set; }
        public DateTime? StartedAt { get; private set; }
        public DateTime? EndedAt { get; private set; }
        public string Status { get; private set; } = Waiting;
        public string JoinCode { get; private set; } = Guid.NewGuid().ToString("N").Substring(0, 6);
        public int CurrentQuestionIndex { get; private set; } = -1;

        public virtual Quiz Quiz { get; protected set; } = null!;
        public virtual AppUser Host { get; protected set; } = null!;
        public virtual List<QuizSessionParticipant> Participants { get; protected set; } = new List<QuizSessionParticipant>();
    }
}
