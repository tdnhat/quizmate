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
            JoinCode = Guid.NewGuid().ToString("N")[..6].ToUpperInvariant(),
            Status = QuizSessionStatus.Waiting,
        };

        // Players read codes off a screen and type them in any case. Codes made before
        // 2026-12-13 were stored in lower case, so both stored forms are accepted.
        public static string NormalizeJoinCode(string? joinCode) => (joinCode ?? string.Empty).Trim().ToUpperInvariant();

        public bool MatchesJoinCode(string? joinCode) =>
            !string.IsNullOrWhiteSpace(joinCode)
            && string.Equals(NormalizeJoinCode(joinCode), JoinCode.ToUpperInvariant(), StringComparison.Ordinal);

        public bool IsJoinable => Status is QuizSessionStatus.Waiting or QuizSessionStatus.Active;

        public bool IsHost(int userId) => HostId == userId;

        public Question? CurrentQuestion => CurrentQuestionIndex >= 0
            ? Publication.Questions.OrderBy(question => question.Index).ThenBy(question => question.Id).ElementAtOrDefault(CurrentQuestionIndex)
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

        /// <summary>
        /// The open question, when it is the one being answered. <paramref name="currentQuestion"/> is the publication's
        /// question at <see cref="CurrentQuestionIndex"/>, loaded on its own so an answer does not load the whole quiz.
        /// The grader checks the submitted answers.
        /// </summary>
        public Question GetAnswerableQuestion(Question? currentQuestion, int questionId)
        {
            if (currentQuestion == null || currentQuestion.QuizId != PublishedId || currentQuestion.Id != questionId)
            {
                throw new BadRequestException("Invalid question");
            }

            return currentQuestion;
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

        /// <summary>Seconds left to answer the current question, rounded up; the full limit when its start time is unknown.</summary>
        public int GetRemainingAnswerSeconds(Question question, DateTime now)
        {
            var timeLimitSeconds = QuizSessionParticipant.GetAnswerTimeLimitSeconds(question);
            if (!CurrentQuestionStartedAt.HasValue)
            {
                return timeLimitSeconds;
            }

            var elapsedSeconds = Math.Max(0d, (now - CurrentQuestionStartedAt.Value).TotalSeconds);
            return (int)Math.Ceiling(Math.Clamp(timeLimitSeconds - elapsedSeconds, 0d, timeLimitSeconds));
        }

        /// <summary>
        /// Whether the right answer to a question of this session may be shown: once the session is over,
        /// for a question the host has moved past, or for the open question after its time limit.
        /// <paramref name="position"/> is the question's place in the publication, counted from 0.
        /// </summary>
        public bool CanRevealAnswer(Question question, int position, DateTime now)
        {
            if (question.QuizId != PublishedId)
            {
                throw new NotFoundException("Question not found in this session");
            }

            if (Status == QuizSessionStatus.Completed || position < CurrentQuestionIndex)
            {
                return true;
            }

            return position == CurrentQuestionIndex
                && CurrentQuestionStartedAt.HasValue
                && now >= CurrentQuestionStartedAt.Value.AddSeconds(QuizSessionParticipant.GetAnswerTimeLimitSeconds(question));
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
