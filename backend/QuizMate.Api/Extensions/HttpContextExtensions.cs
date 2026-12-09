namespace QuizMate.Api.Extensions
{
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
