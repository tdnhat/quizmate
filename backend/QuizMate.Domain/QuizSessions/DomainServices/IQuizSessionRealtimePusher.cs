using QuizMate.Domain.Common;
using QuizMate.Domain.Entities;

namespace QuizMate.Domain.QuizSessions.DomainServices
{
    /// <summary>
    /// Pushes a live session's changes to the host and participants whose connections subscribed to the session.
    /// Call it after the change is saved. A failed push is logged and never fails the use case.
    /// </summary>
    public interface IQuizSessionRealtimePusher : IDomainService
    {
        Task PushRealtimeWhenParticipantJoinedAsync(QuizSessionParticipant participant, string userName, CancellationToken cancellationToken = default);

        Task PushRealtimeWhenParticipantLeftAsync(QuizSessionParticipant participant, CancellationToken cancellationToken = default);

        Task PushRealtimeWhenStartedAsync(QuizSession session, CancellationToken cancellationToken = default);

        /// <summary>The host moved on: completes the previous question, if any, and starts the current one.</summary>
        Task PushRealtimeWhenQuestionStartedAsync(QuizSession session, bool completedPreviousQuestion, CancellationToken cancellationToken = default);

        Task PushRealtimeWhenScoreUpdatedAsync(QuizSessionParticipant participant, QuizSessionAnswer answer, int? timeTaken, CancellationToken cancellationToken = default);

        /// <summary>The host moved past the last question: completes it and sends the final standings.</summary>
        Task PushRealtimeWhenCompletedAsync(QuizSession session, bool completedPreviousQuestion, CancellationToken cancellationToken = default);

        /// <summary>The host ended the session from the live controls: sends the final standings.</summary>
        Task PushRealtimeWhenEndedAsync(QuizSession session, CancellationToken cancellationToken = default);
    }
}
