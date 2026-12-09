using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Question
    {
        internal static Question Create(QuestionDraft draft)
        {
            var question = new Question();
            question.Update(draft);
            return question;
        }

        public void Update(QuestionDraft draft)
        {
            EnsureValid(draft);
            Text = draft.Text;
            QuestionType = draft.QuestionType;
            Points = draft.Points;
            ImageUrl = draft.ImageUrl;
            Explanation = draft.Explanation;

            var keep = draft.Answers.Where(a => a.Id.HasValue).Select(a => a.Id!.Value).ToHashSet();
            Answers.RemoveAll(a => !keep.Contains(a.Id));

            foreach (var answerDraft in draft.Answers)
            {
                var existing = answerDraft.Id.HasValue ? Answers.FirstOrDefault(a => a.Id == answerDraft.Id) : null;
                if (existing == null)
                {
                    Answers.Add(Answer.Create(answerDraft));
                }
                else
                {
                    existing.Update(answerDraft);
                }
            }
        }

        private static void EnsureValid(QuestionDraft draft)
        {
            if (string.IsNullOrWhiteSpace(draft.Text))
            {
                throw new BadRequestException("A question must have text.");
            }

            if (!QuestionTypes.Contains(draft.QuestionType))
            {
                throw new BadRequestException($"A question type must be one of: {string.Join(", ", QuestionTypes)}.");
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
