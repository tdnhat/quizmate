using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Question
    {
        internal static Question Create(QuestionDraft draft, int index)
        {
            var question = new Question();
            question.Update(draft, index);
            return question;
        }

        internal void Update(QuestionDraft draft, int index)
        {
            EnsureValid(draft);
            Index = index;
            Text = draft.Text;
            QuestionType = draft.QuestionType;
            Points = draft.Points;
            ImageUrl = draft.ImageUrl;
            Explanation = draft.Explanation;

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

        private static void EnsureValid(QuestionDraft draft)
        {
            if (string.IsNullOrWhiteSpace(draft.Text))
            {
                throw new BadRequestException("A question must have text.");
            }


            if (draft.Points < 1)
            {
                throw new BadRequestException("A question must be worth at least 1 point.");
            }

            if (draft.Answers.Count < MinAnswers)
            {
                throw new BadRequestException($"A question must have at least {MinAnswers} answers.");
            }

            if (draft.Answers.Any(answer => string.IsNullOrWhiteSpace(answer.Text)))
            {
                throw new BadRequestException("An answer must have text.");
            }

            if (!draft.Answers.Any(answer => answer.IsCorrect))
            {
                throw new BadRequestException("A question must have a correct answer.");
            }
        }
    }
}
