using QuizMate.Application.Abstractions.Realtime;

namespace QuizMate.Application.Assignments.Realtime
{
    public interface IAssignmentRealtimePusher : IRealtimePusher
    {
        Task<HashSet<int>> RecipientsAsync(int id, CancellationToken cancellationToken);

        Task NotifyAssignmentAsync(int id, HashSet<int>? previous = null, int? submitterId = null);
    }
}
