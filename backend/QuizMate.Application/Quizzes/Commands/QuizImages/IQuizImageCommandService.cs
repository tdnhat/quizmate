using QuizMate.Application.Abstractions;
using QuizMate.Contracts.QuizImages.Responses;

namespace QuizMate.Application.Quizzes.Commands.QuizImages
{
    internal interface IQuizImageCommandService : IFeatureService
    {
        Task<ThumbnailResponse> UploadAsync(FileUpload? file, CancellationToken cancellationToken);

        Task DestroyAsync(string publicId, CancellationToken cancellationToken);
    }
}
