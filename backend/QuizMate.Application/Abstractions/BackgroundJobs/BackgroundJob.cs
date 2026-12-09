namespace QuizMate.Application.Abstractions.BackgroundJobs;

public abstract class BackgroundJob<TArguments>
{
    // Queued jobs persist this method name and its parameter types.
    public Task ExecuteAsync(TArguments arguments, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        return ExecuteCoreAsync(arguments, cancellationToken);
    }

    protected abstract Task ExecuteCoreAsync(TArguments arguments, CancellationToken cancellationToken);
}
