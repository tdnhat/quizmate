namespace QuizMate.Application.Abstractions.Messaging
{
    /// <summary>A use case that changes state. Declare as a record carrying only data.</summary>
    public interface ICommand<TResponse> { }

    /// <summary>A command with no result.</summary>
    public interface ICommand : ICommand<Unit> { }

    /// <summary>A use case that only reads. Declare as a record carrying only data.</summary>
    public interface IQuery<TResponse> { }

    public interface ICommandHandler<in TCommand, TResponse> where TCommand : ICommand<TResponse>
    {
        Task<TResponse> HandleAsync(TCommand command, CancellationToken cancellationToken);
    }

    public interface IQueryHandler<in TQuery, TResponse> where TQuery : IQuery<TResponse>
    {
        Task<TResponse> HandleAsync(TQuery query, CancellationToken cancellationToken);
    }

    public interface ICommandDispatcher
    {
        Task<TResponse> SendAsync<TResponse>(ICommand<TResponse> command, CancellationToken cancellationToken = default);
    }

    public interface IQueryDispatcher
    {
        Task<TResponse> QueryAsync<TResponse>(IQuery<TResponse> query, CancellationToken cancellationToken = default);
    }

    /// <summary>The result of a command that returns nothing.</summary>
    public readonly record struct Unit
    {
        public static readonly Unit Value = default;
        public static Task<Unit> Task { get; } = System.Threading.Tasks.Task.FromResult(Value);
    }
}
