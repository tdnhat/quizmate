using QuizMate.Application.Abstractions;

namespace QuizMate.Application.Interfaces
{
    public interface IImageStorage
    {
        string GetPublicId(string imageUrl) => imageUrl.Split('/').Last().Split('.')[0];

        Task<string> UploadQuizThumbnailAsync(FileUpload file, CancellationToken cancellationToken = default);
        Task<string> UploadUserAvatarAsync(FileUpload file, CancellationToken cancellationToken = default);
        Task<string> UploadQuestionImageAsync(FileUpload file, CancellationToken cancellationToken = default);
        Task<string> DestroyThumbnailAsync(string publicId, CancellationToken cancellationToken = default);
        Task<string> DestroyAvatarAsync(string publicId, CancellationToken cancellationToken = default);
        Task<string> DestroyQuestionImageAsync(string publicId, CancellationToken cancellationToken = default);
    }
}
