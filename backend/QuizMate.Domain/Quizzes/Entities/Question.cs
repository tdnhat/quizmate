using QuizMate.Domain.Common;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Quizzes.Entities
{
    public class Question : Entity
    {
        protected Question()
        {
        }

        public const int MinAnswers = 2;
        public const string SingleChoice = "SingleChoice";
        public const string TrueFalse = "TrueFalse";

        /// <summary>The question types the quiz form offers; the database accepts only these.</summary>
        public static readonly IReadOnlyList<string> QuestionTypes = [SingleChoice, TrueFalse];

        public string Text { get; private set; } = string.Empty;
        public string QuestionType { get; private set; } = SingleChoice;
        public int Points { get; private set; } = 1;
        public string? ImageUrl { get; private set; }
        public string? Explanation { get; private set; }
        public int QuizId { get; private set; }

        public virtual Quiz Quiz { get; protected set; } = null!;
        public virtual List<Answer> Answers { get; protected set; } = new List<Answer>();

        internal static Question Create(QuestionDraft draft)
        {
            var question = new Question();
            question.Update(draft);
            return question;
        }

        /// <summary>Replaces the question's fields and makes its answers match the draft (same rules as <see cref="Quiz.ReplaceQuestions"/>).</summary>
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

        /// <summary>
        /// The rules grading relies on: a question earns positive points and can be answered correctly.
        /// Result.Grade and live sessions score against them.
        /// </summary>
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
