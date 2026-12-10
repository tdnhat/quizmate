using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Results.DomainEvents;

namespace QuizMate.Domain.Results.Entities
{
    public partial class Result
    {
        /// <summary>Grades against a published copy with its questions and answers loaded.</summary>
        public static Result Submit(
            int quizId,
            Quiz publication,
            int userId,
            int timeTaken,
            IEnumerable<(int QuestionId, int AnswerId)> answers,
            DateTime attemptedAt)
        {
            if (timeTaken < 0)
            {
                throw new BadRequestException("Time taken cannot be negative.");
            }

            answers = answers.ToList();
            if (answers.GroupBy(a => a.QuestionId).Any(group => group.Count() > 1))
            {
                throw new BadRequestException("Each question can be answered only once.");
            }

            if (publication.Status != QuizStatus.PublishedCopy || publication.OriginalQuizId != quizId)
            {
                throw new BadRequestException("The selected version does not belong to this quiz.");
            }

            var questions = publication.Questions;
            if (answers.Any(a => !questions.Any(q => q.Id == a.QuestionId
                    && q.Answers.Any(answer => answer.Id == a.AnswerId))))
            {
                throw new BadRequestException("Each answer must belong to its question in this quiz.");
            }

            var result = new Result
            {
                QuizId = quizId,
                PublishedId = publication.Id,
                AppUserId = userId,
                AttemptedAt = attemptedAt,
                TimeTaken = timeTaken,
                ResultAnswers = answers.Select(a => ResultAnswer.Create(publication.Id, a.QuestionId, a.AnswerId)).ToList(),
            };
            result.Grade(questions, publication.PassingScore);
            result.AddDomainEvent(new ResultSubmittedDomainEvent(quizId, userId));
            return result;
        }

        private void Grade(IReadOnlyList<Question> questions, int passingScore)
        {
            MaxScore = questions.Sum(q => q.Points);
            CorrectAnswersCount = 0;
            IncorrectAnswersCount = 0;

            foreach (var resultAnswer in ResultAnswers)
            {
                var question = questions.FirstOrDefault(q => q.Id == resultAnswer.QuestionId);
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

            UnansweredCount = questions.Count - ResultAnswers.Count;
            Score = ResultAnswers.Sum(ra => ra.EarnedPoints);

            // PassRate is a fraction. PassingScore is a percentage.
            IsPassed = PassRate * 100 >= passingScore;
        }
    }
}
