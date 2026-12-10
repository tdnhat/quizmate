using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.Analytics.Entities
{
    public partial class ParentWeeklyDigest : AuditEntity, IAggregateRoot
    {
        protected ParentWeeklyDigest()
        {
        }

        public int ParentId { get; private set; }
        public int StudentId { get; private set; }
        public DateTime WeekStartUtc { get; private set; }
        public DateTime WeekEndUtc { get; private set; }
        public int TotalStudySeconds { get; private set; }
        public int QuizzesCompleted { get; private set; }
        public int AssignmentsCompleted { get; private set; }
        public decimal AveragePassRate { get; private set; }
        public string SummaryJson { get; private set; } = "{}";
        public bool IsRead { get; private set; }

        public virtual AppUser Parent { get; protected set; } = null!;
        public virtual AppUser Student { get; protected set; } = null!;
    }
}
