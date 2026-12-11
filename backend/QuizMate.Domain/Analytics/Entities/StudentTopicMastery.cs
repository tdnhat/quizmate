using QuizMate.Domain.Account.Entities;
using QuizMate.Domain.Common;
using QuizMate.Domain.Curriculum.Entities;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Analytics.Entities
{
    public partial class StudentTopicMastery : FullAuditEntity, IAggregateRoot
    {
        protected StudentTopicMastery()
        {
        }

        public int StudentId { get; private set; }
        public int SubjectId { get; private set; }
        public int TopicId { get; private set; }
        public CognitiveLevel CognitiveLevel { get; private set; }
        public int TotalAttempted { get; private set; }
        public int TotalCorrect { get; private set; }
        public decimal WeightedScore { get; private set; }
        public decimal MasteryScore { get; private set; }
        public DateTime LastPracticedAt { get; private set; }

        public virtual AppUser Student { get; protected set; } = null!;
        public virtual Subject Subject { get; protected set; } = null!;
        public virtual Topic Topic { get; protected set; } = null!;
    }
}
