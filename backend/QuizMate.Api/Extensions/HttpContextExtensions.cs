namespace QuizMate.Api.Extensions
{
    public static class RequestHeader
    {
        /// <summary>The caller's realtime connection, sent with a REST request that changes a live session.</summary>
        public const string WsConnectionId = "Ws-Connection-Id";
    }

    public static class HttpContextExtensions
    {
        public static string GetWsConnectionId(this HttpContext? context)
        {
            if (context == null || !context.Request.Headers.TryGetValue(RequestHeader.WsConnectionId, out var connectionId))
            {
                return string.Empty;
            }
            return connectionId.ToString();
        }
    }
}
