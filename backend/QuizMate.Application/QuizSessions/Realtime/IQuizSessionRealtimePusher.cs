using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Application.QuizSessions.Realtime
{
    /// <summary>Call after commit. Delivery failures are logged without failing the use case.</summary>
    internal interface IQuizSessionRealtimePusher : IRealtimePusher
    {
        Task PushRealtimeWhenParticipantJoinedAsync(QuizSessionParticipant participant, string userName, CancellationToken cancellationToken = default);

        Task PushRealtimeWhenParticipantLeftAsync(QuizSessionParticipant participant, CancellationToken cancellationToken = default);

        Task PushRealtimeWhenStartedAsync(QuizSession session, CancellationToken cancellationToken = default);

        /// <summary>The host moved on: completes the previous question, if any, and starts the current one.</summary>
        Task PushRealtimeWhenQuestionStartedAsync(QuizSession session, bool completedPreviousQuestion, CancellationToken cancellationToken = default);

        Task PushRealtimeWhenScoreUpdatedAsync(QuizSessionParticipant participant, QuizSessionAnswer answer, int? timeTaken, CancellationToken cancellationToken = default);

        /// <summary>The host moved past the last question: completes it and sends the final standings.</summary>
        Task PushRealtimeWhenCompletedAsync(QuizSession session, bool completedPreviousQuestion, CancellationToken cancellationToken = default);

        Task PushRealtimeWhenEndedAsync(QuizSession session, CancellationToken cancellationToken = default);
    }
}
