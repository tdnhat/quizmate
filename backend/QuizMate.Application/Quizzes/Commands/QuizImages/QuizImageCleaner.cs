using QuizMate.Application.Abstractions.Jobs;
using QuizMate.Application.Interfaces;
using QuizMate.Application.Quizzes.Jobs;

namespace QuizMate.Application.Quizzes.Commands.QuizImages
{
    internal sealed class QuizImageCleaner : IQuizImageCleaner
    {
        private readonly IImageStorage _imageStorage;
        private readonly OnDeleteQuizThumbnailJob _onDeleteQuizThumbnailJob;
        private readonly ILogger<QuizImageCleaner> _logger;
        private readonly IBackgroundJobManager? _backgroundJobManager;

        public QuizImageCleaner(IImageStorage imageStorage
            , OnDeleteQuizThumbnailJob onDeleteQuizThumbnailJob
            , ILogger<QuizImageCleaner> logger
            , IBackgroundJobManager? backgroundJobManager = null)
        {
            _imageStorage = imageStorage;
            _onDeleteQuizThumbnailJob = onDeleteQuizThumbnailJob;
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
                        await _onDeleteQuizThumbnailJob.ExecuteAsync(publicId, cancellationToken);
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
