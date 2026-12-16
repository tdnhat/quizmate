namespace QuizMate.Infrastructure.Settings;

public sealed class BackgroundJobSettings
{
    public const string SectionName = "BackgroundJobs";

    public bool Enabled { get; set; }
    public bool WorkerEnabled { get; set; } = true;
    public int WorkerCount { get; set; } = 2;
    public bool PrepareSchema { get; set; } = true;
    public bool DashboardEnabled { get; set; }
    public int[] ReplaySessionIds { get; set; } = [];
}
