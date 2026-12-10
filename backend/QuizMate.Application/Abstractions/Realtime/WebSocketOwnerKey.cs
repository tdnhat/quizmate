using System.Globalization;

namespace QuizMate.Application.Abstractions.Realtime
{
    public static class WebSocketOwnerKey
    {
        public static string ForUser(int userId) => userId.ToString(CultureInfo.InvariantCulture);

        public static string ForGuest(Guid guestId) => $"guest:{guestId:N}";
    }
}
