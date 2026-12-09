using Microsoft.AspNetCore.SignalR;

namespace QuizMate.Api.Infrastructure
{
    /// <summary>Captures the caller per invocation because IHttpContextAccessor is unreliable during hub events.</summary>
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
