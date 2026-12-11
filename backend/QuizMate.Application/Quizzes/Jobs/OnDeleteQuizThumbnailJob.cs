using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Jobs;

/// <summary>Deletes retired images once no quiz or question references them.</summary>
public class OnDeleteQuizThumbnailJob : BaseJob
{
    private readonly IQuizRepository quizRepo;
    private readonly IImageStorage _imageStorage;
    private readonly ILogger<OnDeleteQuizThumbnailJob> _logger;

    public OnDeleteQuizThumbnailJob(IQuizRepository quizRepo
        , IImageStorage imageStorage
        , ILogger<OnDeleteQuizThumbnailJob> logger)
    {
        _quizRepo = quizRepo;
        _imageStorage = imageStorage;
        _logger = logger;
    }

    public async Task ExecuteAsync(string publicId, CancellationToken cancellationToken)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(publicId) ||
                await _quizRepo.IsImageInUseAsync(publicId, cancellationToken))
            {
                return;
            }

            var result = await _imageStorage.DestroyThumbnailAsync(publicId, cancellationToken);
            if (result is not ("ok" or "not found"))
            {
                throw new InvalidOperationException("Image storage could not delete the quiz thumbnail.");
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException || !cancellationToken.IsCancellationRequested)
        {
            _logger.LogError(ex, "Background job {JobName} failed", nameof(OnDeleteQuizThumbnailJob));
            throw;
        }
    }
}
