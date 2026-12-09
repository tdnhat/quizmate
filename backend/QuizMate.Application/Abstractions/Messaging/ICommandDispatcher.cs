namespace QuizMate.Application.Abstractions.Messaging
{
    public interface ICommandDispatcher
    {
        Task<TResponse> SendAsync<TResponse>(ICommand<TResponse> command, CancellationToken cancellationToken = default);
    }
}
