namespace QuizMate.Contracts.QuizSessions.Responses
{
    public class SubmitQuizSessionAnswerResponse
    {
        /// <summary>True only for a fully correct answer; a partial-credit answer is not correct but can earn points.</summary>
        public bool IsCorrect { get; set; }

        /// <summary><see cref="BasePoints"/> plus <see cref="TimeBonus"/>.</summary>
        public decimal Points { get; set; }

        /// <summary>The graded points, partial credit included.</summary>
        public decimal BasePoints { get; set; }
        public decimal TimeBonus { get; set; }
        public int? TimeTaken { get; set; }
        public decimal NewScore { get; set; }
    }
}
