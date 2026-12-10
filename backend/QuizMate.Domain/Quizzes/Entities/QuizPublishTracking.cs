using QuizMate.Domain.Common;
using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Quizzes.Entities
{
    /// <summary>One publish request and its outcome, read by the Studio when a realtime notice is missed.</summary>
    public partial class QuizPublishTracking : AuditEntity, IAggregateRoot
    {
        public const int ErrorMessageMaxLength = 1000;
        public const int ConnectionIdMaxLength = 128;
        public const int JobIdMaxLength = 64;

        protected QuizPublishTracking()
        {
        }

        public int QuizId { get; private set; }
        public int RequestedById { get; private set; }
        /// <summary>The draft row version the author published. A later edit makes the request stale.</summary>
        public uint ExpectedVersion { get; private set; }
        /// <summary>The realtime connection that asked to publish, which receives the outcome.</summary>
        public string? ConnectionId { get; private set; }
        public string? JobId { get; private set; }
        public QuizPublishStatus Status { get; private set; } = QuizPublishStatus.InProgress;
        public int? PublishedId { get; private set; }
        public string? ErrorMessage { get; private set; }
        public DateTime? CompletedAt { get; private set; }
    }
}
