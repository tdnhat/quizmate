using System.Security.Claims;
using QuizMate.Api.Extensions;
using QuizMate.Application.Abstractions;

namespace QuizMate.Api.Infrastructure
{
    /// <summary>The user of the current HTTP request, or of the SignalR connection in a hub invocation.</summary>
    public sealed class HttpCurrentUser(IHttpContextAccessor httpContextAccessor, HubCaller hubCaller) : ICurrentUser
    {
        private ClaimsPrincipal Principal =>
            hubCaller.User ?? httpContextAccessor.HttpContext?.User ?? new ClaimsPrincipal(new ClaimsIdentity());

        public bool IsAuthenticated => Principal.Identity?.IsAuthenticated == true;

        public string Id
        {
            get
            {
                var id = Principal.GetUserId();
                return string.IsNullOrEmpty(id)
                    ? throw new UnauthorizedAccessException("The request has no authenticated user.")
                    : id;
            }
        }

        public string Email => Principal.GetEmail();
        public string UserName => Principal.GetUsername();
        public bool IsAdmin => Principal.IsInRole("Admin");
        public bool IsInRole(string role) => Principal.IsInRole(role);
    }
}
