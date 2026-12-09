namespace QuizMate.Infrastructure.Hangfire;

/// <summary>A job created during a transaction, kept so it can be enqueued or deleted when the transaction ends.</summary>
public class HangfireJobModel
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
}
