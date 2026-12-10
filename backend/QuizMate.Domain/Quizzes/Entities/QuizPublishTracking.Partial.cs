using QuizMate.Domain.Enums;

namespace QuizMate.Domain.Quizzes.Entities
{
    public partial class QuizPublishTracking
    {
        public static QuizPublishTracking Start(int quizId, int requestedById, uint expectedVersion, string? connectionId) => new()
        {
            QuizId = quizId,
            RequestedById = requestedById,
            ExpectedVersion = expectedVersion,
            ConnectionId = string.IsNullOrWhiteSpace(connectionId) || connectionId.Length > ConnectionIdMaxLength
                ? null
                : connectionId,
            Status = QuizPublishStatus.InProgress,
        };

        public bool IsInProgress() => Status == QuizPublishStatus.InProgress;

        public void AttachJob(string jobId) => JobId = jobId.Length > JobIdMaxLength ? jobId[..JobIdMaxLength] : jobId;

        public void Succeed(int publishedId, DateTime utcNow)
        {
            Status = QuizPublishStatus.Succeeded;
            PublishedId = publishedId;
            ErrorMessage = null;
            CompletedAt = utcNow;
        }

        /// <summary>Failures are recorded with a bulk update, outside the change tracker of the failed publish.</summary>
        public static string ToErrorMessage(string message) =>
            message.Length > ErrorMessageMaxLength ? message[..ErrorMessageMaxLength] : message;
    }
}
