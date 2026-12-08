using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Entities
{
    /// <summary>A live, host-driven run of a quiz: Waiting → Active → Completed.</summary>
    public class QuizSession : IAuditableEntity
    {
        public const string Waiting = "Waiting";
        public const string Active = "Active";
        public const string Completed = "Completed";

        public string Id { get; set; } = Guid.NewGuid().ToString();
        public string QuizId { get; set; }
        public Quiz Quiz { get; set; }
        public string HostId { get; set; }
        public AppUser Host { get; set; }
        public List<QuizSessionParticipant> Participants { get; set; } = new List<QuizSessionParticipant>();
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? StartedAt { get; set; }
        public DateTime? EndedAt { get; set; }
        public string Status { get; set; } = Waiting;
        public string JoinCode { get; set; } = Guid.NewGuid().ToString("N").Substring(0, 6);
        public int CurrentQuestionIndex { get; set; } = -1;

        public static QuizSession Create(string quizId, string hostId) => new() { QuizId = quizId, HostId = hostId, Status = Waiting };

        /// <summary>Whether players can still join: the session has not completed.</summary>
        public bool IsJoinable => Status is Waiting or Active;

        public bool IsHost(string userId) => HostId == userId;

        /// <summary>The question being played, or null before the first question. Needs Quiz.Questions loaded.</summary>
        public Question? CurrentQuestion => CurrentQuestionIndex >= 0 ? Quiz?.Questions.ElementAtOrDefault(CurrentQuestionIndex) : null;

        public void Start(string userId, DateTime now)
        {
            EnsureHost(userId, "Only the host can start the session");
            if (Status != Waiting)
            {
                throw new ConflictException("Session already started");
            }
            Status = Active;
            StartedAt = now;
        }

        /// <summary>Moves to the next question. Returns false and completes the session after the last question.</summary>
        public bool AdvanceQuestion(string userId, DateTime now)
        {
            EnsureHost(userId, "Only the host can control questions");
            EnsureActive();

            CurrentQuestionIndex++;
            if (CurrentQuestionIndex >= Quiz.Questions.Count)
            {
                Complete(now);
                return false;
            }
            return true;
        }

        /// <summary>Ends the session from the live host controls; a completed session cannot be ended again.</summary>
        public void End(string userId, DateTime now)
        {
            EnsureHost(userId, "Only the host can end the session");
            if (Status == Completed)
            {
                throw new ConflictException("Session already completed");
            }
            Complete(now);
        }

        /// <summary>Completes the session; ending it again only moves the end time.</summary>
        public void Complete(DateTime now)
        {
            Status = Completed;
            EndedAt = now;
        }

        public void EnsureActive()
        {
            if (Status != Active)
            {
                throw new ConflictException("Session is not active");
            }
        }

        private void EnsureHost(string userId, string message)
        {
            if (!IsHost(userId))
            {
                throw new ForbiddenException(message);
            }
        }
    }
}
