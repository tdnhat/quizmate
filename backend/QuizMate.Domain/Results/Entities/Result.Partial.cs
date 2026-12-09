using QuizMate.Domain.Entities;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Results.DomainEvents;

namespace QuizMate.Domain.Results.Entities
{
    public partial class Result
    {
        /// <summary>
        /// A graded attempt of <paramref name="quiz"/>, which must have its questions and answers loaded. Raises
        /// <see cref="QuizCompletedDomainEvent"/>, so saving the result also counts the completion.
        /// </summary>
        public static Result Submit(
            Quiz quiz,
            int userId,
            int timeTaken,
            IEnumerable<(int QuestionId, int AnswerId)> answers,
            DateTime attemptedAt)
        {
            answers = answers.ToList();
            if (answers.GroupBy(a => a.QuestionId).Any(group => group.Count() > 1))
            {
                // Grading would count each copy, so a score could exceed the quiz's maximum.
                throw new BadRequestException("Each question can be answered only once.");
            }

            var result = new Result
            {
                QuizId = quiz.Id,
                AppUserId = userId,
                AttemptedAt = attemptedAt,
                TimeTaken = timeTaken,
                ResultAnswers = answers.Select(a => ResultAnswer.Create(a.QuestionId, a.AnswerId)).ToList(),
            };
            result.Grade(quiz);
            result.AddDomainEvent(new QuizCompletedDomainEvent(quiz.Id));
            return result;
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

                resultAnswer.Grade(selectedAnswer, question.Points);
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
