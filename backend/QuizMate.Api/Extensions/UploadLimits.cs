namespace QuizMate.Api.Extensions;

public static class UploadLimits
{
    /// <summary>
    /// Request cap for image uploads: the 5 MB image limit plus room for the multipart envelope,
    /// so an image just over 5 MB still gets the friendly validation message instead of a bare 413.
    /// </summary>
    public const long ImageRequestBytes = 6 * 1024 * 1024;
}
