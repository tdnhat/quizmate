using QuizMate.Domain.Enums;

namespace QuizMate.Application.Abstractions.Realtime
{
    public interface IAccountRealtimePusher : IRealtimePusher
    {
        Task NotifyAsync(IEnumerable<int> userIds, WebSocketEnum.MessageContentType code);
    }
}
