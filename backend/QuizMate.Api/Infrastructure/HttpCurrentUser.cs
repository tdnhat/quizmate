using System.Security.Claims;
using QuizMate.Api.Extensions;
using QuizMate.Application.Abstractions;

namespace QuizMate.Api.Infrastructure
{
    /// <summary>The user of the current HTTP request, or of the SignalR connection in a hub invocation.</summary>
    public sealed class HttpCurrentUser : ICurrentUser
    {
        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly HubCaller _hubCaller;

        public HttpCurrentUser(IHttpContextAccessor httpContextAccessor
            , HubCaller hubCaller)
        {
            _httpContextAccessor = httpContextAccessor;
            _hubCaller = hubCaller;
        }

        private ClaimsPrincipal Principal =>
            _hubCaller.User ?? _httpContextAccessor.HttpContext?.User ?? new ClaimsPrincipal(new ClaimsIdentity());

        public bool IsAuthenticated => Principal.Identity?.IsAuthenticated == true;

        public int Id
        {
            get
            {
                var id = Principal.GetUserId();
                return id;
            }
        }

        public string Email => Principal.GetEmail();
        public string UserName => Principal.GetUsername();
        public bool IsAdmin => Principal.IsInRole("Admin");
        public bool IsInRole(string role) => Principal.IsInRole(role);

        public string? WsConnectionId
        {
            get
            {
                var connectionId = _hubCaller.ConnectionId ?? _httpContextAccessor.HttpContext.GetWsConnectionId();
                return string.IsNullOrEmpty(connectionId) ? null : connectionId;
            }
        }
    }
}
