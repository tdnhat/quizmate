using System.Security.Cryptography;
using System.Text;

namespace QuizMate.Infrastructure.Http;

public static class AuthorizationHelper
{
    /// <summary>
    /// Upper-case hex HMAC-SHA256 of <c>{timestamp}.{data}</c> with <paramref name="secretKey"/>. The receiver
    /// computes the same over the raw request body and the <see cref="RequestHeader.XTimestamp"/> header.
    /// </summary>
    public static string GenerateHmacSignature(string data, string timestamp, string secretKey)
    {
        var message = $"{timestamp}.{data}";
        var hash = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secretKey), Encoding.UTF8.GetBytes(message));
        return Convert.ToHexString(hash);
    }
}
