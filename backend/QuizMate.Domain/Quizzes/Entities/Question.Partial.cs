using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Question
    {
        internal static Question Create(QuestionDraft draft, int index, bool strictValidation = true)
        {
            var question = new Question();
            question.Update(draft, index, strictValidation);
            return question;
        }

        internal void Update(QuestionDraft draft, int index, bool strictValidation = true)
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
                EnsureValid(draft.Text, draft.Points, draft.TimeLimitSeconds, draft.Answers.Count
                    , draft.Answers.Select(answer => (answer.Text, answer.IsCorrect)));
            }

            Index = index;
            Text = draft.Text ?? string.Empty;
            QuestionType = draft.QuestionType;
            Points = draft.Points;
            TimeLimitSeconds = draft.TimeLimitSeconds;
            ImageUrl = draft.ImageUrl;
            Explanation = draft.Explanation;

            var keep = draft.Answers.Where(a => a.Id.HasValue).Select(a => a.Id!.Value).ToHashSet();
            Answers.RemoveAll(a => !keep.Contains(a.Id));

            for (var answerIndex = 0; answerIndex < draft.Answers.Count; answerIndex++)
            {
                var answerDraft = draft.Answers[answerIndex];
                var existing = answerDraft.Id.HasValue ? Answers.FirstOrDefault(a => a.Id == answerDraft.Id) : null;
                var normalizedAnswer = answerDraft with { Text = answerDraft.Text ?? string.Empty };
                if (existing == null)
                {
                    Answers.Add(Answer.Create(normalizedAnswer, answerIndex));
                }
                else
                {
                    existing.Update(normalizedAnswer, answerIndex);
                }
            }
        }

        internal void EnsurePublishable() =>
            EnsureValid(Text, Points, TimeLimitSeconds, Answers.Count
                , Answers.Select(answer => (answer.Text, answer.IsCorrect)));

        private static void EnsureValid(string text
            , int points
            , int? timeLimitSeconds
            , int answerCount
            , IEnumerable<(string Text, bool IsCorrect)> answers)
        {
            if (string.IsNullOrWhiteSpace(text))
            {
                throw new BadRequestException("A question must have text.");
            }

            if (points < 1)
            {
                throw new BadRequestException("A question must be worth at least 1 point.");
            }

            if (timeLimitSeconds is < MinTimeLimitSeconds or > MaxTimeLimitSeconds)
            {
                throw new BadRequestException(
                    $"A question time limit must be between {MinTimeLimitSeconds} and {MaxTimeLimitSeconds} seconds.");
            }

            if (answerCount < MinAnswers)
            {
                throw new BadRequestException($"A question must have at least {MinAnswers} answers.");
            }

            var answerList = answers.ToList();
            if (answerList.Any(answer => string.IsNullOrWhiteSpace(answer.Text)))
            {
                throw new BadRequestException("An answer must have text.");
            }

            if (!answerList.Any(answer => answer.IsCorrect))
            {
                throw new BadRequestException("A question must have a correct answer.");
            }
        }
    }
}
