using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.QuizSessions.Entities
{
    public partial class QuizSession
    {
        public static QuizSession Create(int quizId, int publishedId, int hostId, int? classroomId = null) => new()
        {
            QuizId = quizId,
            PublishedId = publishedId,
            HostId = hostId,
            ClassroomId = classroomId,
            JoinCode = Guid.NewGuid().ToString("N")[..6],
            Status = QuizSessionStatus.Waiting,
        };

        public bool IsJoinable => Status is QuizSessionStatus.Waiting or QuizSessionStatus.Active;

        public bool IsHost(int userId) => HostId == userId;

        public Question? CurrentQuestion => CurrentQuestionIndex >= 0
            ? Publication.Questions.OrderBy(question => question.Index).ElementAtOrDefault(CurrentQuestionIndex)
            : null;

        public void Start(int userId, DateTime now)
        {
            EnsureHost(userId, "Only the host can start the session");
            if (Status != QuizSessionStatus.Waiting)
            {
                throw new ConflictException("Session already started");
            }

            Status = QuizSessionStatus.Active;
            StartedAt = now;
        }

        public bool AdvanceQuestion(int userId, DateTime now)
        {
            EnsureHost(userId, "Only the host can control questions");
            EnsureActive();

            CurrentQuestionIndex++;
            if (CurrentQuestionIndex >= Publication.Questions.Count)
            {
                Complete(now);
                return false;
            }

            CurrentQuestionStartedAt = now;
            return true;
        }

        public void End(int userId, DateTime now)
        {
            EnsureHost(userId, "Only the host can end the session");
            if (Status == QuizSessionStatus.Completed)
            {
                throw new ConflictException("Session already completed");
            }

            Complete(now);
        }

        public void Close(int userId, DateTime now)
        {
            EnsureHost(userId, "Only the host can end the session");
            Complete(now);
        }

        /// <summary>The open question, when it is the one being answered. The grader checks the submitted answers.</summary>
        public Question GetAnswerableQuestion(int questionId)
        {
            var question = CurrentQuestion;
            if (question == null || question.Id != questionId)
            {
                throw new BadRequestException("Invalid question");
            }

            return question;
        }

        public int ComputeAnswerTimeTakenSeconds(Question question, DateTime answeredAt)
        {
            if (!CurrentQuestionStartedAt.HasValue)
            {
                throw new ConflictException("No question is currently active.");
            }

            var elapsedSeconds = Math.Max(0d, (answeredAt - CurrentQuestionStartedAt.Value).TotalSeconds);
            var timeLimitSeconds = QuizSessionParticipant.GetAnswerTimeLimitSeconds(question);
            if (elapsedSeconds > timeLimitSeconds + AnswerTimeGraceSeconds)
            {
                throw new ConflictException("The time limit for this question has expired.");
            }

            return (int)Math.Floor(Math.Min(elapsedSeconds, timeLimitSeconds));
        }

        public void EnsureActive()
        {
            if (Status != QuizSessionStatus.Active)
            {
                throw new ConflictException("Session is not active");
            }
        }

        private void Complete(DateTime now)
        {
            Status = QuizSessionStatus.Completed;
            EndedAt = now;
            CurrentQuestionStartedAt = null;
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
