namespace QuizMate.Infrastructure.Settings;

public sealed class ImageStorageSettings
{
    public const string SectionName = "ImageStorage";

    public string? Provider { get; set; }

    internal bool UsesS3 => string.Equals(Provider, S3Settings.SectionName, StringComparison.OrdinalIgnoreCase);
}
