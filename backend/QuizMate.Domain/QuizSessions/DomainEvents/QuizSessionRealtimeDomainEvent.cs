using QuizMate.Domain.Common;
using QuizMate.Domain.Realtime.WebSockets;

namespace QuizMate.Domain.QuizSessions.DomainEvents
{
    /// <summary>
    /// A realtime message for the connections of <paramref name="UserIds"/>, narrowed to those subscribed to
    /// <paramref name="HubType"/> with <paramref name="HubData"/> when a hub is given. Published by
    /// <see cref="DomainServices.IQuizSessionRealtimePusher"/> after the change it reports is saved, never raised
    /// by an entity, so its handler runs outside the transaction.
    /// </summary>
    /// <param name="Data">The message content, serialised as the message's <c>message</c>.</param>
    /// <param name="WsConnectionId">The connection of the request that caused the message, sent as <c>senderId</c>.</param>
    public sealed record QuizSessionRealtimeDomainEvent(object Data
        , WebSocketEnum.MessageContentType MessageType
        , IReadOnlyCollection<int> UserIds
        , string? WsConnectionId = null
        , WebSocketEnum.ActionType? HubType = null
        , string? HubData = null) : IDomainEvent;
}
