namespace QuizMate.Api.Extensions
{
    public static class RequestHeader
    {
        /// <summary>The caller's realtime connection, sent with a REST request that changes a live session.</summary>
        public const string WsConnectionId = "Ws-Connection-Id";
    }
}
