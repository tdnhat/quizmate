using System.Collections.Concurrent;
using Microsoft.AspNetCore.Http;
using QuizMate.Contracts.Quiz;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Entities;

namespace QuizMate.IntegrationTests.Infrastructure;

/// <summary>In-memory image storage that mimics the URL shape of a hosted image service.</summary>
public sealed class FakeImageStorage : ICloudinaryService
{
    public const string BaseUrl = "https://images.test/quizmate";

    private readonly ConcurrentDictionary<string, byte> _objects = new();

    public bool Exists(string url) => _objects.ContainsKey(url);

    public Task<string> UploadQuizThumbnailAsync(IFormFile file) => Upload(file, "thumbnails");
    public Task<string> UploadUserAvatarAsync(IFormFile file) => Upload(file, "avatars");
    public Task<string> UploadQuestionImageAsync(IFormFile file) => Upload(file, "questions");

    public Task<string> DestroyThumbnailAsync(string publicId) => Destroy("thumbnails", publicId);
    public Task<string> DestroyAvatarAsync(string publicId) => Destroy("avatars", publicId);
    public Task<string> DestroyQuestionImageAsync(string publicId) => Destroy("questions", publicId);

    private Task<string> Upload(IFormFile file, string folder)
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
    public Task<Quiz> GenerateQuizAsync(GenerateAiQuizRequestDto request)
    {
        var quiz = new Quiz
        {
            Title = request.Title,
            Description = $"Generated quiz about {request.Title}",
            CategoryId = request.CategoryId,
            Slug = request.Title.ToLowerInvariant().Replace(' ', '-'),
            Difficulty = request.Difficulty,
            TimeMinutes = request.NumQuestions,
            PassingScore = 70,
            Questions = Enumerable.Range(1, request.NumQuestions).Select(i => new Question
            {
                Text = $"{request.Title} question {i}?",
                QuestionType = "SingleChoice",
                Points = 1,
                Explanation = request.IncludeExplanations ? "Because." : null,
                Answers = new List<Answer>
                {
                    new() { Text = "Right", IsCorrect = true },
                    new() { Text = "Wrong", IsCorrect = false },
                },
            }).ToList(),
        };
        return Task.FromResult(quiz);
    }
}
