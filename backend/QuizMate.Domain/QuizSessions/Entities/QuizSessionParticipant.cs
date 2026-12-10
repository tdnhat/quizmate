using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.QuizSessions.Entities
{
    public partial class QuizSessionParticipant : Entity, IAggregateRoot
    {
        public const int AnswerTimeLimitSeconds = 30;
        public const int MaxGuestNameLength = 50;
        public const string AlreadyAnsweredMessage = "You have already answered this question";

        protected QuizSessionParticipant()
        {
        }

        public int QuizSessionId { get; private set; }
        public int? UserId { get; private set; }
        public Guid? GuestId { get; private set; }
        public string? GuestName { get; private set; }
        public string ConnectionId { get; private set; } = string.Empty;
        /// <summary>Sum of <see cref="Answers"/> points; not stored. Queries compute it with <c>Answers.Sum(a =&gt; a.PointsEarned)</c>.</summary>
        public int Score => Answers.Sum(answer => answer.PointsEarned);
        public bool IsGuest => !UserId.HasValue;
        public int DisplayUserId => UserId ?? -Id;
        public string DisplayName => User?.UserName ?? GuestName ?? string.Empty;
        public bool IsActive { get; private set; } = true;
        public DateTime JoinedAt { get; private set; }
        public DateTime? LeftAt { get; private set; }

        public virtual QuizSession QuizSession { get; protected set; } = null!;
        public virtual AppUser? User { get; protected set; }
        public virtual List<QuizSessionAnswer> Answers { get; protected set; } = [];
    }
}
