using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Quizzes.Repositories;

namespace QuizMate.Application.Quizzes.Jobs;

/// <summary>
/// Deletes a quiz thumbnail or question image that a quiz delete or update stopped using,
/// unless another quiz or question still references it.
/// </summary>
public class OnDeleteQuizThumbnailJob : BaseJob
{
    private readonly IQuizRepository _quizRepository;
    private readonly IImageStorage _imageStorage;

    public OnDeleteQuizThumbnailJob(IQuizRepository quizRepository
        , IImageStorage imageStorage
        , IServiceScopeFactory serviceScopeFactory) : base(serviceScopeFactory)
    {
        _quizRepository = quizRepository;
        _imageStorage = imageStorage;
    }

    public async Task ExecuteAsync(string publicId, CancellationToken cancellationToken)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(publicId) ||
                await _quizRepository.IsImageInUseAsync(publicId, cancellationToken))
            {
                return;
            }

            var result = await _imageStorage.DestroyThumbnailAsync(publicId, cancellationToken);
            if (result is not ("ok" or "not found"))
            {
                throw new InvalidOperationException("Image storage could not delete the quiz thumbnail.");
            }
        }
        catch (Exception ex)
        {
            await AlertAsync(GetType().Name, ex.Message);
            throw;
        }
    }
}
