using System.Collections.Concurrent;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Contracts.QuizGeneration.Requests;
using QuizMate.Contracts.QuizGeneration.Responses;

namespace QuizMate.IntegrationTests.Infrastructure;

/// <summary>In-memory image storage that mimics the URL shape of a hosted image service.</summary>
public sealed class FakeImageStorage : IImageStorage
{
    public const string BaseUrl = "https://images.test/quizmate";

    private readonly ConcurrentDictionary<string, byte> _objects = new();

    public bool Exists(string url) => _objects.ContainsKey(url);

    public Task<string> UploadQuizThumbnailAsync(FileUpload file, CancellationToken cancellationToken = default) => Upload(file, "thumbnails");
    public Task<string> UploadUserAvatarAsync(FileUpload file, CancellationToken cancellationToken = default) => Upload(file, "avatars");
    public Task<string> UploadQuestionImageAsync(FileUpload file, CancellationToken cancellationToken = default) => Upload(file, "questions");

    public Task<string> DestroyThumbnailAsync(string publicId, CancellationToken cancellationToken = default) => Destroy("thumbnails", publicId);
    public Task<string> DestroyAvatarAsync(string publicId, CancellationToken cancellationToken = default) => Destroy("avatars", publicId);
    public Task<string> DestroyQuestionImageAsync(string publicId, CancellationToken cancellationToken = default) => Destroy("questions", publicId);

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

/// <summary>Deterministic stand-in for the external AI quiz service.</summary>
public sealed class FakeQuizAiService : IQuizAiService
{
    public Task<GeneratedQuizDraftResponse> GenerateQuizAsync(GenerateQuizRequest request, CancellationToken cancellationToken = default)
    {
        var questions = Enumerable.Range(1, request.NumQuestions)
            .Select(i => new GeneratedQuizQuestionResponse(
                $"{request.Title} question {i}?", "SingleChoice", 1, null,
                request.IncludeExplanations ? "Because." : null,
                [
                    new GeneratedQuizAnswerResponse("Right", true, null),
                    new GeneratedQuizAnswerResponse("Wrong", false, null),
                ])).ToList();

        return Task.FromResult(new GeneratedQuizDraftResponse(
            request.Title, $"Generated quiz about {request.Title}", request.CategoryId, request.Difficulty,
            request.NumQuestions, 70, true, [], questions));
    }
}
