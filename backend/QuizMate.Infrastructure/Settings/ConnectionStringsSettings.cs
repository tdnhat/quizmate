namespace QuizMate.Infrastructure.Settings;

public sealed class ConnectionStringsSettings
{
    public const string SectionName = "ConnectionStrings";

    public string? DefaultConnection { get; set; }
}
