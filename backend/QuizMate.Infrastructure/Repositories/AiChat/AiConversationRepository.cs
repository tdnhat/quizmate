using Microsoft.EntityFrameworkCore;
using QuizMate.Domain.AiChat.Entities;
using QuizMate.Domain.AiChat.Repositories;
using QuizMate.Infrastructure.Data;

namespace QuizMate.Infrastructure.Repositories.AiChat;

public sealed class AiConversationRepository
    : Repository<AiConversation>, IAiConversationRepository
{
    public AiConversationRepository(IDbFactory dbFactory)
        : base(dbFactory)
    {
    }

    public IQueryable<AiConversation> GetQueryByUser(int userId) =>
        GetQuery(conversation => conversation.UserId == userId);

    public Task<AiConversation?> FindOwnedAsync(
        int conversationId,
        int userId,
        bool includeMessages,
        CancellationToken cancellationToken)
    {
        var query = GetQueryByUser(userId);
        if (includeMessages)
        {
            query = query.Include(conversation => conversation.Messages);
        }

        return query.SingleOrDefaultAsync(conversation => conversation.Id == conversationId, cancellationToken);
    }
}
