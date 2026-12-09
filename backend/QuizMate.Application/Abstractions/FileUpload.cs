namespace QuizMate.Application.Abstractions
{
    public sealed record FileUpload(Stream Content, string FileName, string ContentType, long Length) : IDisposable
    {
        public void Dispose() => Content.Dispose();
    }
}
