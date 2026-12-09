using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Interfaces;

namespace QuizMate.Application.Account.Jobs;

/// <summary>Deletes an avatar image that a profile replaced or reset.</summary>
public class OnDeleteAvatarImageJob : BaseJob
{
    private readonly IImageStorage _imageStorage;

    public OnDeleteAvatarImageJob(IImageStorage imageStorage
        , IServiceScopeFactory serviceScopeFactory) : base(serviceScopeFactory)
    {
        _imageStorage = imageStorage;
    }

    public async Task ExecuteAsync(string publicId, CancellationToken cancellationToken)
    {
        try
        {
            await _imageStorage.DestroyAvatarAsync(publicId, cancellationToken);
        }
        catch (Exception ex)
        {
            await AlertAsync(GetType().Name, ex.Message);
            throw;
        }
    }
}
