namespace QuizMate.Application.Abstractions
{
    /// <summary>Transport-neutral uploaded file stream passed from API endpoints to storage services.</summary>
    public sealed record FileUpload(Stream Content, string FileName, string ContentType, long Length) : IDisposable
    {
        public void Dispose() => Content.Dispose();
    }
}
