using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Domain.QuizSessions.Entities;

namespace QuizMate.Application.QuizSessions.Realtime
{
    internal interface IQuizSessionRealtimePusher : IRealtimePusher
    {
        Task PushRealtimeWhenParticipantJoinedAsync(QuizSessionParticipant participant, string userName, CancellationToken cancellationToken = default);

        Task PushRealtimeWhenParticipantLeftAsync(QuizSessionParticipant participant, CancellationToken cancellationToken = default);

        Task PushRealtimeWhenStartedAsync(QuizSession session, CancellationToken cancellationToken = default);

        Task PushRealtimeWhenQuestionStartedAsync(QuizSession session, bool completedPreviousQuestion, CancellationToken cancellationToken = default);

        Task PushRealtimeWhenScoreUpdatedAsync(QuizSessionParticipant participant, QuizSessionAnswer answer, int? timeTaken, CancellationToken cancellationToken = default);

        Task PushRealtimeWhenCompletedAsync(QuizSession session, bool completedPreviousQuestion, CancellationToken cancellationToken = default);

        Task PushRealtimeWhenEndedAsync(QuizSession session, CancellationToken cancellationToken = default);
    }
}
