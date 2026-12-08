using System.Security.Claims;
using Microsoft.AspNetCore.SignalR;

namespace QuizMate.Api.Infrastructure
{
    /// <summary>The user of the SignalR connection whose hub method runs in the current scope.</summary>
    public sealed class HubCaller
    {
        public ClaimsPrincipal? User { get; set; }
    }

    /// <summary>
    /// Gives each hub invocation's scope the connection's user, so <see cref="HttpCurrentUser"/> works in
    /// services called from hubs, where IHttpContextAccessor is not reliable.
    /// </summary>
    public sealed class HubCallerFilter : IHubFilter
    {
        public ValueTask<object?> InvokeMethodAsync(HubInvocationContext invocationContext, Func<HubInvocationContext, ValueTask<object?>> next)
        {
            invocationContext.ServiceProvider.GetRequiredService<HubCaller>().User = invocationContext.Context.User;
            return next(invocationContext);
        }

        public Task OnConnectedAsync(HubLifetimeContext context, Func<HubLifetimeContext, Task> next)
        {
            context.ServiceProvider.GetRequiredService<HubCaller>().User = context.Context.User;
            return next(context);
        }

        public Task OnDisconnectedAsync(HubLifetimeContext context, Exception? exception, Func<HubLifetimeContext, Exception?, Task> next)
        {
            context.ServiceProvider.GetRequiredService<HubCaller>().User = context.Context.User;
            return next(context, exception);
        }
    }
}
