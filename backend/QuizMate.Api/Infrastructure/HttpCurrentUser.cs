using System.Security.Claims;
using QuizMate.Api.Extensions;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Abstractions.Realtime;
using QuizMate.Domain.Constants;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Api.Infrastructure
{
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
        public bool IsGuest => IsAuthenticated && Principal.IsGuestSession();

        public int Id
        {
            get
            {
                if (IsGuest)
                {
                    throw new UnauthorizedException("Guest sessions do not have a registered user ID.");
                }

                var id = Principal.GetUserId();
                return id;
            }
        }

        public Guid? GuestId => IsGuest && Principal.TryGetGuestId(out var guestId) ? guestId : null;
        public int? GuestSessionId => IsGuest && Principal.TryGetGuestSessionId(out var sessionId) ? sessionId : null;

        public string WsOwnerKey
        {
            get
            {
                if (IsGuest)
                {
                    var guestId = GuestId ?? throw new UnauthorizedException("The request has no valid guest identifier.");
                    return WebSocketOwnerKey.ForGuest(guestId);
                }

                return WebSocketOwnerKey.ForUser(Id);
            }
        }

        public string Email => Principal.GetEmail();
        public string UserName => Principal.GetUsername();
        public bool IsAdmin => Principal.IsInRole(RoleNames.Admin);
        public bool IsInRole(string role) => Principal.IsInRole(role);

        public string? WsConnectionId
        {
            get
            {
                var connectionId = _hubCaller.ConnectionId ?? _httpContextAccessor.HttpContext.GetWsConnectionId();
                return string.IsNullOrEmpty(connectionId) ? null : connectionId;
            }
        }

        public string? Locale
        {
            get
            {
                var header = _httpContextAccessor.HttpContext?.Request.Headers.AcceptLanguage.ToString();
                if (string.IsNullOrWhiteSpace(header))
                {
                    return null;
                }

                var primary = header.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                    .FirstOrDefault()
                    ?.Split(';')[0]
                    .Trim();

                if (string.IsNullOrEmpty(primary))
                {
                    return null;
                }

                if (primary.StartsWith("vi", StringComparison.OrdinalIgnoreCase))
                {
                    return "vi";
                }

                if (primary.StartsWith("en", StringComparison.OrdinalIgnoreCase))
                {
                    return "en";
                }

                return null;
            }
        }
    }
}
