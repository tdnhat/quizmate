using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Interfaces;

namespace QuizMate.Application.Account.Jobs;

/// <summary>Deletes an avatar image that a profile replaced or reset.</summary>
public class OnDeleteAvatarImageJob : BaseJob
{
    private readonly IImageStorage _imageStorage;
    private readonly ILogger<OnDeleteAvatarImageJob> _logger;

    public OnDeleteAvatarImageJob(IImageStorage imageStorage
        , ILogger<OnDeleteAvatarImageJob> logger)
    {
        _imageStorage = imageStorage;
        _logger = logger;
    }

    public async Task ExecuteAsync(string publicId, CancellationToken cancellationToken)
    {
        try
        {
            await _imageStorage.DestroyAvatarAsync(publicId, cancellationToken);
        }
        catch (Exception ex) when (ex is not OperationCanceledException || !cancellationToken.IsCancellationRequested)
        {
            _logger.LogError(ex, "Background job {JobName} failed", nameof(OnDeleteAvatarImageJob));
            throw;
        }
    }
}
