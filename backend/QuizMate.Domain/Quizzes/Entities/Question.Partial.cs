using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Question
    {
        internal static void EnsurePublishable(QuestionDraft draft) =>
            EnsureValid(draft.Text, draft.Points, draft.TimeLimitSeconds, draft.Answers.Count
                , draft.Answers.Select(answer => (answer.Text, answer.IsCorrect)));

        internal QuestionDraft ToDraft() => new(Id, Text, QuestionType, Points, ImageUrl, Explanation
            , Answers.OrderBy(answer => answer.Index)
                .Select(answer => new AnswerDraft(answer.Id, answer.Text, answer.IsCorrect, answer.Explanation))
                .ToList()
            , TimeLimitSeconds);

        internal static Question Create(QuestionDraft draft, int index, bool strictValidation = true)
        {
            var question = new Question();
            question.UpdateContent(draft, index, strictValidation);
            question.Answers = draft.Answers.Select((answer, answerIndex) => Answer.Create(answer, answerIndex)).ToList();
            return question;
        }

        internal void Update(QuestionDraft draft, int index, bool strictValidation = true)
        {
            UpdateContent(draft, index, strictValidation);

            var keep = draft.Answers.Where(a => a.Id.HasValue).Select(a => a.Id!.Value).ToHashSet();
            Answers.RemoveAll(a => !keep.Contains(a.Id));

            for (var answerIndex = 0; answerIndex < draft.Answers.Count; answerIndex++)
            {
                var answerDraft = draft.Answers[answerIndex];
                var existing = answerDraft.Id.HasValue ? Answers.FirstOrDefault(a => a.Id == answerDraft.Id) : null;
                if (existing == null)
                {
                    Answers.Add(Answer.Create(answerDraft, answerIndex));
                }
                else
                {
                    existing.Update(answerDraft, answerIndex);
                }
            }
        }

        private void UpdateContent(QuestionDraft draft, int index, bool strictValidation)
        {
            if (draft.Points < 1)
            {
                throw new BadRequestException("A question must be worth at least 1 point.");
            }

            if (draft.TimeLimitSeconds is < MinTimeLimitSeconds or > MaxTimeLimitSeconds)
            {
                throw new BadRequestException(
                    $"A question time limit must be between {MinTimeLimitSeconds} and {MaxTimeLimitSeconds} seconds.");
            }

            if (strictValidation)
            {
                EnsurePublishable(draft);
            }

            Index = index;
            Text = draft.Text ?? string.Empty;
            QuestionType = draft.QuestionType;
            Points = draft.Points;
            TimeLimitSeconds = draft.TimeLimitSeconds;
            ImageUrl = draft.ImageUrl;
            Explanation = draft.Explanation;
        }

        internal IReadOnlyList<QuizPublishError> GetPublishErrors(int questionIndex) =>
            FindProblems(Text, Points, TimeLimitSeconds, Answers.Count
                    , Answers.OrderBy(answer => answer.Index).Select(answer => (answer.Text, answer.IsCorrect)))
                .Select(problem => new QuizPublishError(questionIndex, problem.Field, problem.Message))
                .ToList();

        private static void EnsureValid(string text
            , int points
            , int? timeLimitSeconds
            , int answerCount
            , IEnumerable<(string Text, bool IsCorrect)> answers)
        {
            var problem = FindProblems(text, points, timeLimitSeconds, answerCount, answers).FirstOrDefault();
            if (problem != default)
            {
                throw new BadRequestException(problem.Message);
            }
        }

        /// <summary>Lists every reason the question cannot be published, so authors see them all at once.</summary>
        private static IEnumerable<(string Field, string Message)> FindProblems(string text
            , int points
            , int? timeLimitSeconds
            , int answerCount
            , IEnumerable<(string Text, bool IsCorrect)> answers)
        {
            if (string.IsNullOrWhiteSpace(text))
            {
                yield return ("text", "A question must have text.");
            }

            if (points < 1)
            {
                yield return ("points", "A question must be worth at least 1 point.");
            }

            if (timeLimitSeconds is < MinTimeLimitSeconds or > MaxTimeLimitSeconds)
            {
                yield return ("timeLimitSeconds"
                    , $"A question time limit must be between {MinTimeLimitSeconds} and {MaxTimeLimitSeconds} seconds.");
            }

            if (answerCount < MinAnswers)
            {
                yield return ("answers", $"A question must have at least {MinAnswers} answers.");
            }

            var answerList = answers.ToList();
            if (answerList.Any(answer => string.IsNullOrWhiteSpace(answer.Text)))
            {
                yield return ("answers", "An answer must have text.");
            }

            if (!answerList.Any(answer => answer.IsCorrect))
            {
                yield return ("answers", "A question must have a correct answer.");
            }
        }
    }
}
