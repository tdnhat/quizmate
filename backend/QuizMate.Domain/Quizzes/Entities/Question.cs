using QuizMate.Domain.Common;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Question : Entity
    {
        public const int MinAnswers = 2;
        public const string SingleChoice = "SingleChoice";
        public const string TrueFalse = "TrueFalse";

        public static readonly IReadOnlyList<string> QuestionTypes = [SingleChoice, TrueFalse];

        protected Question()
        {
        }

        public string Text { get; private set; } = string.Empty;
        public string QuestionType { get; private set; } = SingleChoice;
        public int Points { get; private set; } = 1;
        public string? ImageUrl { get; private set; }
        public string? Explanation { get; private set; }
        public int QuizId { get; private set; }

        public virtual Quiz Quiz { get; protected set; } = null!;
        public virtual List<Answer> Answers { get; protected set; } = [];
    }
}
