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

        public int Id { get; set; }
        public int QuizId { get; private set; }
        public Quiz Quiz { get; set; } = null!;
        public int HostId { get; private set; }
        public AppUser Host { get; set; } = null!;
        public List<QuizSessionParticipant> Participants { get; set; } = new List<QuizSessionParticipant>();
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? StartedAt { get; private set; }
        public DateTime? EndedAt { get; private set; }
        public string Status { get; private set; } = Waiting;
        public string JoinCode { get; private set; } = Guid.NewGuid().ToString("N").Substring(0, 6);
        public int CurrentQuestionIndex { get; private set; } = -1;

        public static QuizSession Create(int quizId, int hostId) => new() { QuizId = quizId, HostId = hostId, Status = Waiting };

        /// <summary>Whether players can still join: the session has not completed.</summary>
        public bool IsJoinable => Status is Waiting or Active;

        public bool IsHost(int userId) => HostId == userId;

        /// <summary>The question being played, or null before the first question. Needs Quiz.Questions loaded.</summary>
        public Question? CurrentQuestion => CurrentQuestionIndex >= 0 ? Quiz?.Questions.ElementAtOrDefault(CurrentQuestionIndex) : null;

        public void Start(int userId, DateTime now)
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
        public bool AdvanceQuestion(int userId, DateTime now)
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
        public void End(int userId, DateTime now)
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

        private void EnsureHost(int userId, string message)
        {
            if (!IsHost(userId))
            {
                throw new ForbiddenException(message);
            }
        }
    }
}
