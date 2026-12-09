using System.Security.Claims;

namespace QuizMate.Api.Infrastructure
{
    public sealed class HubCaller
    {
        public ClaimsPrincipal? User { get; set; }
        public string? ConnectionId { get; set; }
    }
}
