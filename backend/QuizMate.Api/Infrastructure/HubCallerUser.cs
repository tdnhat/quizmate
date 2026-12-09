using System.Security.Claims;
using Microsoft.AspNetCore.SignalR;

namespace QuizMate.Api.Infrastructure
{
    /// <summary>The SignalR connection, and its user, whose hub event runs in the current scope.</summary>
    public sealed class HubCaller
    {
        public ClaimsPrincipal? User { get; set; }
        public string? ConnectionId { get; set; }
    }

    /// <summary>
    /// Gives each hub invocation's scope the connection and its user, so <see cref="HttpCurrentUser"/> works in
    /// services called from hubs, where IHttpContextAccessor is not reliable.
    /// </summary>
    public sealed class HubCallerFilter : IHubFilter
    {
        public ValueTask<object?> InvokeMethodAsync(HubInvocationContext invocationContext, Func<HubInvocationContext, ValueTask<object?>> next)
        {
            SetCaller(invocationContext.ServiceProvider, invocationContext.Context);
            return next(invocationContext);
        }

        public Task OnConnectedAsync(HubLifetimeContext context, Func<HubLifetimeContext, Task> next)
        {
            SetCaller(context.ServiceProvider, context.Context);
            return next(context);
        }

        public Task OnDisconnectedAsync(HubLifetimeContext context, Exception? exception, Func<HubLifetimeContext, Exception?, Task> next)
        {
            SetCaller(context.ServiceProvider, context.Context);
            return next(context, exception);
        }

        private static void SetCaller(IServiceProvider serviceProvider, HubCallerContext context)
        {
            var caller = serviceProvider.GetRequiredService<HubCaller>();
            caller.User = context.User;
            caller.ConnectionId = context.ConnectionId;
        }
    }
}
