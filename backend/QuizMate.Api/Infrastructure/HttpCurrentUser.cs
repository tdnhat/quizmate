using System.Security.Claims;
using QuizMate.Api.Extensions;
using QuizMate.Application.Abstractions;

namespace QuizMate.Api.Infrastructure
{
    public sealed class HttpCurrentUser(IHttpContextAccessor httpContextAccessor) : ICurrentUser
    {
        private ClaimsPrincipal Principal =>
            httpContextAccessor.HttpContext?.User ?? new ClaimsPrincipal(new ClaimsIdentity());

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
