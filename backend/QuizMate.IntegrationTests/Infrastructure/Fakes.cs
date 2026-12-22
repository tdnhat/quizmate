using System.Collections.Concurrent;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;

namespace QuizMate.IntegrationTests.Infrastructure;

/// <summary>In-memory image storage that mimics the URL shape of a hosted image service.</summary>
public sealed class FakeImageStorage : IImageStorage
{
    public const string BaseUrl = "https://images.test/quizmate";

    private readonly ConcurrentDictionary<string, byte> _objects = new();

    public bool Exists(string url) => _objects.ContainsKey(url);

    public Task<string> UploadQuizThumbnailAsync(FileUpload file, CancellationToken cancellationToken = default) => Upload(file, "thumbnails");
    public Task<string> UploadUserAvatarAsync(FileUpload file, CancellationToken cancellationToken = default) => Upload(file, "avatars");

    public Task<string> DestroyThumbnailAsync(string publicId, CancellationToken cancellationToken = default) => Destroy("thumbnails", publicId);
    public Task<string> DestroyAvatarAsync(string publicId, CancellationToken cancellationToken = default) => Destroy("avatars", publicId);

    private Task<string> Upload(FileUpload file, string folder)
    {
        var url = $"{BaseUrl}/{folder}/{Guid.NewGuid():N}{Path.GetExtension(file.FileName)}";
        _objects[url] = 0;
        return Task.FromResult(url);
    }

    private Task<string> Destroy(string folder, string publicId)
    {
        var removed = _objects.Keys
            .Where(url => url.StartsWith($"{BaseUrl}/{folder}/{publicId}.", StringComparison.Ordinal))
            .Count(url => _objects.TryRemove(url, out _));
        return Task.FromResult(removed > 0 ? "ok" : "not found");
    }
}

/// <summary>
/// Primary handler for an outbound HTTP client: records each request as sent (headers and body) and answers with
/// <paramref name="responseJson"/>.
/// </summary>
public sealed class RecordingHttpMessageHandler(ConcurrentQueue<RecordedHttpRequest> requests, string? responseJson) : HttpMessageHandler
{
    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        var body = request.Content == null ? string.Empty : await request.Content.ReadAsStringAsync(cancellationToken);
        requests.Enqueue(new RecordedHttpRequest(
            request.Method,
            request.RequestUri,
            request.Headers.ToDictionary(header => header.Key, header => string.Join(",", header.Value)),
            body));

        if (responseJson == null)
        {
            throw new TaskCanceledException("Simulated upstream timeout.");
        }

        return new HttpResponseMessage(System.Net.HttpStatusCode.OK)
        {
            Content = new StringContent(responseJson, System.Text.Encoding.UTF8, "application/json"),
        };
    }
}

public sealed record RecordedHttpRequest(HttpMethod Method, Uri? Uri, IReadOnlyDictionary<string, string> Headers, string Body);
