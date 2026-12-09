using QuizMate.Domain.Common;

namespace QuizMate.Domain.Realtime.WebSockets
{
    public static class WebSocketEnum
    {
        /// <summary>
        /// The hub a message belongs to. It is the message's <c>action</c>, and a connection subscribes to a hub
        /// (with the hub's data, such as a session id) to receive its messages.
        /// </summary>
        public enum ActionType
        {
            /// <summary>Messages about the connection itself, such as <see cref="MessageContentType.WsConnected"/>.</summary>
            [StringValue("NotifyConnectionId")]
            WsConnectionId = 0,

            [StringValue("QuizSessionHub")]
            QuizSession = 1,
        }

        /// <summary>
        /// What a message says happened. The client reads it to decide what to do with the message content.
        /// The numbers are the client contract: add new members, never renumber.
        /// </summary>
        public enum MessageContentType
        {
            SubscribeHub = 0,
            UnsubscribeHub = 1,

            /// <summary>The connection is stored and ready; the message is its id, which REST requests send as Ws-Connection-Id.</summary>
            WsConnected = 2,

            // 100 - 199 Quiz session messages
            QuizSessionParticipantJoined = 100,
            QuizSessionParticipantLeft = 101,
            QuizSessionStarted = 102,
            QuizSessionQuestionStarted = 103,
            QuizSessionQuestionCompleted = 104,
            QuizSessionScoreUpdated = 105,
            QuizSessionCompleted = 106,
            QuizSessionEnded = 107,
        }
    }
}
