using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.QuizSessions.Entities
{
    public partial class QuizSession
    {
        public static QuizSession Create(int quizId, int hostId) => new()
        {
            QuizId = quizId,
            HostId = hostId,
            JoinCode = Guid.NewGuid().ToString("N")[..6],
            Status = Waiting,
        };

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

        /// <summary>Closes the session through REST. Repeating the close refreshes the end time.</summary>
        public void Close(int userId, DateTime now)
        {
            EnsureHost(userId, "Only the host can end the session");
            Complete(now);
        }

        private void Complete(DateTime now)
        {
            Status = Completed;
            EndedAt = now;
        }

        public (Question Question, Answer Answer) GetAnswerableQuestion(int questionId, int answerId)
        {
            var question = CurrentQuestion;
            if (question == null || question.Id != questionId)
            {
                throw new BadRequestException("Invalid question");
            }

            var answer = question.Answers.FirstOrDefault(candidate => candidate.Id == answerId)
                ?? throw new BadRequestException("Invalid answer");
            return (question, answer);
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
