using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.QuestionBank.Entities
{
    public partial class QuestionBankItem : FullAuditEntity, IAggregateRoot
    {
        public const int AudioUrlMaxLength = 500;
        public const int ImageUrlMaxLength = 500;

        protected QuestionBankItem()
        {
        }

        public int OwnerId { get; private set; }
        public bool IsPublic { get; private set; }
        public int SubjectId { get; private set; }
        public int? TopicId { get; private set; }
        public CognitiveLevel CognitiveLevel { get; private set; } = CognitiveLevel.Understand;
        public QuestionType QuestionType { get; private set; } = QuestionType.SingleChoice;
        public ContentFormat ContentFormat { get; private set; } = ContentFormat.MarkdownLatex;
        public string Text { get; private set; } = string.Empty;
        public int Points { get; private set; } = 1;
        public int? TimeLimitSeconds { get; private set; }
        public string? ImageUrl { get; private set; }
        public string? AudioUrl { get; private set; }
        public string? Explanation { get; private set; }
        public string? GradingConfig { get; private set; }
        public List<string> Tags { get; private set; } = [];
        public uint Version { get; private set; }

        public virtual AppUser Owner { get; protected set; } = null!;
        public virtual Subject Subject { get; protected set; } = null!;
        public virtual Topic? Topic { get; protected set; }
        public virtual List<QuestionBankAnswer> Answers { get; protected set; } = [];
    }
}
