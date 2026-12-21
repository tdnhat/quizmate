using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class Question : Entity
    {
        public const int MinAnswers = 2;
        public const int MinTimeLimitSeconds = 5;
        public const int MaxTimeLimitSeconds = 600;
        public const int AudioUrlMaxLength = 500;

        protected Question()
        {
        }

        public string Text { get; private set; } = string.Empty;
        public QuestionType QuestionType { get; private set; } = QuestionType.SingleChoice;
        public int Points { get; private set; } = 1;
        public int? TimeLimitSeconds { get; private set; }
        public string? ImageUrl { get; private set; }
        public string? AudioUrl { get; private set; }
        public string? Explanation { get; private set; }
        public int? TopicId { get; private set; }
        public CognitiveLevel CognitiveLevel { get; private set; } = CognitiveLevel.Understand;
        public ContentFormat ContentFormat { get; private set; } = ContentFormat.MarkdownLatex;
        public string? GradingConfig { get; private set; }
        public string? OutlineTitle { get; private set; }
        public string? SectionName { get; private set; }
        public int QuizId { get; private set; }
        public int Index { get; private set; }

        public virtual Quiz Quiz { get; protected set; } = null!;
        public virtual Topic? Topic { get; protected set; }
        public virtual List<Answer> Answers { get; protected set; } = [];
    }
}
