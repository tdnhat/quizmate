using System.Linq.Expressions;
using System.Text.Json.Serialization;
using QuizMate.Domain.Quizzes.Entities;

namespace QuizMate.Contracts.Quizzes.Responses
{
    /// <summary>
    /// The state of one publish request. The publish endpoint, the status endpoint and the realtime notice all
    /// send it; <see cref="Quiz"/> is set only when the publish finished during the request.
    /// </summary>
    public sealed class QuizPublishResponse
    {
        public int TrackingId { get; set; }
        public int QuizId { get; set; }
        /// <summary>InProgress, Succeeded or Failed.</summary>
        public string Status { get; set; } = string.Empty;
        public int? PublishedId { get; set; }
        public string? ErrorMessage { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? CompletedAt { get; set; }
        [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
        public QuizResponse? Quiz { get; set; }

        private static readonly Expression<Func<QuizPublishTracking, QuizPublishResponse>> Selection =
            tracking => new QuizPublishResponse
            {
                TrackingId = tracking.Id,
                QuizId = tracking.QuizId,
                Status = tracking.Status.ToString(),
                PublishedId = tracking.PublishedId,
                ErrorMessage = tracking.ErrorMessage,
                CreatedAt = tracking.CreatedAt,
                CompletedAt = tracking.CompletedAt,
            };

        public static Expression<Func<QuizPublishTracking, QuizPublishResponse>> GetSelection() => Selection;
    }
}
