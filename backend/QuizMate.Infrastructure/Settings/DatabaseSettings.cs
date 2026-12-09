namespace QuizMate.Infrastructure.Settings;

public sealed class DatabaseSettings
{
    public const string SectionName = "Database";

    public bool MigrateOnStartup { get; set; } = true;
}
