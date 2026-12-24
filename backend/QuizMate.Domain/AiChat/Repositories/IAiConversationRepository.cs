using QuizMate.Domain.AiChat.Entities;
using QuizMate.Domain.Common;

namespace QuizMate.Domain.AiChat.Repositories;

public interface IAiConversationRepository : IRepository<AiConversation>
{
    IQueryable<AiConversation> GetQueryByUser(int userId);

    Task<AiConversation?> FindOwnedAsync(
        int conversationId,
        int userId,
        bool includeMessages,
        CancellationToken cancellationToken);
}
