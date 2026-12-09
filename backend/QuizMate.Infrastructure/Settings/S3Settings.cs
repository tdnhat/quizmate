namespace QuizMate.Infrastructure.Settings;

public sealed class S3Settings
{
    public const string SectionName = "S3";

    public string? ServiceUrl { get; set; }
    public string? Bucket { get; set; }
    public string? PublicBaseUrl { get; set; }
    public string? AccessKey { get; set; }
    public string? SecretKey { get; set; }
    public string Region { get; set; } = "us-east-1";
    public bool CreateBucket { get; set; }
}
