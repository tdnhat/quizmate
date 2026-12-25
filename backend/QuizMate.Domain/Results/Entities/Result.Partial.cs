using QuizMate.Domain.Enums;
using QuizMate.Domain.Exceptions;
using QuizMate.Domain.Quizzes.Entities;
using QuizMate.Domain.Results.DomainEvents;
using QuizMate.Domain.Quizzes.Grading;

namespace QuizMate.Domain.Results.Entities
{
    public partial class Result
    {
        public static Result Submit(
            int quizId,
            Quiz publication,
            int userId,
            int timeTaken,
            IEnumerable<SubmittedAnswerInput> answers,
            DateTime attemptedAt,
            ResultSource source = ResultSource.Solo,
            int? assignmentId = null,
            Result? retryOfResult = null)
        {
            if (timeTaken < 0)
            {
                throw new BadRequestException("Time taken cannot be negative.");
            }

            if (!Enum.IsDefined(source))
            {
                throw new BadRequestException("Invalid result source.");
            }

            var answerInputs = answers.ToList();
            if (answerInputs.GroupBy(answer => answer.QuestionId).Any(group => group.Count() > 1))
            {
                throw new BadRequestException("Each question can be answered only once.");
            }

            if (publication.Status != QuizStatus.PublishedCopy || publication.OriginalQuizId != quizId)
            {
                throw new BadRequestException("The selected version does not belong to this quiz.");
            }

            IReadOnlyList<Question> questions = publication.Questions;
            if (retryOfResult != null)
            {
                if (source != ResultSource.Retry || assignmentId.HasValue
                    || retryOfResult.UserId != userId || retryOfResult.QuizId != quizId
                    || retryOfResult.PublishedId != publication.Id || retryOfResult.Source != ResultSource.Solo)
                {
                    throw new BadRequestException("Only your own solo result can be retried.");
                }

                var missed = retryOfResult.ResultAnswers
                    .Where(answer => !answer.IsCorrect)
                    .Select(answer => answer.QuestionId)
                    .ToHashSet();
                questions = questions.Where(question => missed.Contains(question.Id)).ToList();
                if (questions.Count == 0 || questions.Count != missed.Count)
                {
                    throw new BadRequestException("No valid missed questions to retry.");
                }
            }
            else if (source == ResultSource.Retry)
            {
                throw new BadRequestException("A retry requires an original result.");
            }
            var questionsById = questions.ToDictionary(question => question.Id);

            var gradedAnswers = new List<ResultAnswer>(answerInputs.Count);
            foreach (var input in answerInputs)
            {
                if (!questionsById.TryGetValue(input.QuestionId, out var question))
                {
                    throw new BadRequestException("Each answer must belong to its question in this quiz.");
                }

                var outcome = QuestionGrader.Grade(question, input);
                var resultAnswer = ResultAnswer.Create(publication.Id, question.Id, outcome.SingleAnswerId, outcome.SubmittedPayloadJson);
                resultAnswer.ApplyGrade(outcome.IsCorrect, outcome.EarnedPoints);
                gradedAnswers.Add(resultAnswer);
            }

            var result = new Result
            {
                QuizId = quizId,
                PublishedId = publication.Id,
                UserId = userId,
                Source = source,
                AssignmentId = assignmentId,
                RetryOfResultId = retryOfResult?.Id,
                AttemptedAt = attemptedAt,
                TimeTaken = timeTaken,
                ResultAnswers = gradedAnswers,
            };
            result.FinalizeTotals(questions, publication.PassingScore);
            result.AddDomainEvent(new ResultSubmittedDomainEvent(result.QuizId, result.UserId));
            return result;
        }

        public const int MaxTeacherFeedbackLength = 2000;

        public void SetTeacherFeedback(string? feedback, DateTime updatedAt)
        {
            var normalized = feedback?.Trim();
            if (normalized is { Length: > MaxTeacherFeedbackLength })
            {
                throw new BadRequestException($"Teacher feedback cannot exceed {MaxTeacherFeedbackLength} characters.");
            }

            TeacherFeedback = string.IsNullOrEmpty(normalized) ? null : normalized;
            FeedbackUpdatedAt = updatedAt;
        }

        public void MarkAnalyticsProcessed() => AnalyticsProcessed = true;

        private void FinalizeTotals(IReadOnlyList<Question> questions, int passingScore)
        {
            MaxScore = questions.Sum(question => question.Points);
            CorrectAnswersCount = ResultAnswers.Count(answer => answer.IsCorrect);
            IncorrectAnswersCount = ResultAnswers.Count - CorrectAnswersCount;
            UnansweredCount = questions.Count - ResultAnswers.Count;
            Score = ResultAnswers.Sum(answer => answer.EarnedPoints);

            // PassRate is a fraction. PassingScore is a percentage.
            IsPassed = PassRate * 100 >= passingScore;
        }
    }
}
