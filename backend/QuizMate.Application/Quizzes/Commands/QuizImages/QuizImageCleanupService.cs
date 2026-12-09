using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Interfaces;
using QuizMate.Application.Quizzes.Jobs;

namespace QuizMate.Application.Quizzes.Commands.QuizImages
{
    internal sealed class QuizImageCleanupService : IQuizImageCleanupService
    {
        private readonly IImageStorage _imageStorage;
        private readonly OnDeleteQuizThumbnailJob _deleteImageJob;
        private readonly ILogger<QuizImageCleanupService> _logger;
        private readonly IBackgroundJobManager? _backgroundJobManager;

        public QuizImageCleanupService(IImageStorage imageStorage
            , OnDeleteQuizThumbnailJob deleteImageJob
            , ILogger<QuizImageCleanupService> logger
            , IBackgroundJobManager? backgroundJobManager = null)
        {
            _imageStorage = imageStorage;
            _deleteImageJob = deleteImageJob;
            _logger = logger;
            _backgroundJobManager = backgroundJobManager;
        }

        public async Task DeleteUnusedAsync(IEnumerable<string?> imageUrls, CancellationToken cancellationToken)
        {
            foreach (var imageUrl in imageUrls.OfType<string>().Distinct(StringComparer.Ordinal))
            {
                if (string.IsNullOrWhiteSpace(imageUrl))
                {
                    continue;
                }

                try
                {
                    var publicId = _imageStorage.GetPublicId(imageUrl);
                    if (_backgroundJobManager != null)
                    {
                        _backgroundJobManager.Enqueue<OnDeleteQuizThumbnailJob>(job => job.ExecuteAsync(publicId, CancellationToken.None));
                    }
                    else
                    {
                        await _deleteImageJob.ExecuteAsync(publicId, cancellationToken);
                    }
                }
                catch (Exception exception)
                {
                    _logger.LogWarning(exception, "Could not start quiz image cleanup");
                }
            }
        }
    }
}
