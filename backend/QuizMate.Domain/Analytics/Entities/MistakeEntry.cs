using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Enums;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Domain.Analytics.Entities
{
    public partial class MistakeEntry : FullAuditEntity, IAggregateRoot
    {
        protected MistakeEntry()
        {
        }

        public int StudentId { get; private set; }
        public int QuizId { get; private set; }
        public int QuestionId { get; private set; }
        public int? TopicId { get; private set; }
        public CognitiveLevel CognitiveLevel { get; private set; }
        public int WrongCount { get; private set; }
        public int ConsecutiveCorrectCount { get; private set; }
        public bool IsResolved { get; private set; }
        public DateTime LastWrongAt { get; private set; }
        public DateTime? ResolvedAt { get; private set; }

        public virtual AppUser Student { get; protected set; } = null!;
        public virtual Quiz Quiz { get; protected set; } = null!;
        public virtual Question Question { get; protected set; } = null!;
        public virtual Topic? Topic { get; protected set; }
    }
}
