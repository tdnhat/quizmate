using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using QuizMate.Domain.Events;

namespace QuizMate.Domain.Entities
{
    public class Result
    {
        public int Id { get; set; }
        public int AppUserId { get; set; } // User who took the quiz
        public int QuizId { get; set; } // Quiz that was taken
        public int Score { get; set; }
        public int MaxScore { get; set; }
        public int CorrectAnswersCount { get; set; } = 0;
        public int IncorrectAnswersCount { get; set; } = 0;
        public int UnansweredCount { get; set; } = 0;
        public DateTime AttemptedAt { get; set; } = DateTime.UtcNow;
        public int TimeTaken { get; set; } // in seconds
        public bool IsPassed { get; set; } = false;
        public double PassRate { get; set; } = 0;
        public AppUser AppUser { get; set; }
        public Quiz Quiz { get; set; }
        public List<ResultAnswer> ResultAnswers { get; set; } = new List<ResultAnswer>();

        /// <summary>A graded attempt of <paramref name="quiz"/>, which must have its questions and answers loaded.</summary>
        public static (Result Result, QuizCompleted Completed) Submit(Quiz quiz, int userId, int timeTaken, IEnumerable<(int QuestionId, int AnswerId)> answers)
        {
            var result = new Result
            {
                QuizId = quiz.Id,
                AppUserId = userId,
                TimeTaken = timeTaken,
                ResultAnswers = answers.Select(a => new ResultAnswer { QuestionId = a.QuestionId, AnswerId = a.AnswerId }).ToList(),
            };
            result.Grade(quiz);
            return (result, new QuizCompleted(quiz.Id));
        }

        /// <summary>
        /// Scores the answers against <paramref name="quiz"/>. An answer earns the question's points when the selected
        /// answer is correct; answers to unknown questions or answers count as neither correct nor incorrect.
        /// </summary>
        public void Grade(Quiz quiz)
        {
            MaxScore = quiz.Questions.Sum(q => q.Points);
            CorrectAnswersCount = 0;
            IncorrectAnswersCount = 0;

            foreach (var resultAnswer in ResultAnswers)
            {
                var question = quiz.Questions.FirstOrDefault(q => q.Id == resultAnswer.QuestionId);
                var selectedAnswer = question?.Answers.FirstOrDefault(a => a.Id == resultAnswer.AnswerId);
                if (question == null || selectedAnswer == null)
                {
                    continue;
                }

                resultAnswer.IsCorrect = selectedAnswer.IsCorrect;
                resultAnswer.EarnedPoints = selectedAnswer.IsCorrect ? question.Points : 0;
                if (selectedAnswer.IsCorrect)
                {
                    CorrectAnswersCount++;
                }
                else
                {
                    IncorrectAnswersCount++;
                }
            }

            UnansweredCount = quiz.Questions.Count - ResultAnswers.Count;
            Score = ResultAnswers.Sum(ra => ra.EarnedPoints);
            // PassRate is a fraction between 0 and 1; Quiz.PassingScore is a percentage (0-100)
            PassRate = MaxScore > 0 ? (double)Score / MaxScore : 0;
            IsPassed = PassRate * 100 >= quiz.PassingScore;
        }
    }
}