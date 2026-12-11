using System.Security.Cryptography;
using System.Text;

namespace QuizMate.Infrastructure.Http;

public static class HmacSignatureProvider
{
    /// <summary>Upper-case hex HMAC-SHA256 of <c>{timestamp}.{raw body}</c>.</summary>
    public static string GenerateHmacSignature(string data, string timestamp, string secretKey)
    {
        var message = $"{timestamp}.{data}";
        var hash = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secretKey), Encoding.UTF8.GetBytes(message));
        return Convert.ToHexString(hash);
    }
}
