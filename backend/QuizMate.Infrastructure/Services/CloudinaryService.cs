using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.Extensions.Options;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Exceptions;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.Services
{
    public class CloudinaryService : IImageStorage
    {
        private readonly Cloudinary _cloudinary;
        private const string QUIZ_THUMBNAILS_FOLDER = "quizmate/thumbnails";
        private const string USER_AVATARS_FOLDER = "quizmate/avatars";
        private const string QUESTION_IMAGES_FOLDER = "quizmate/questions";

        public CloudinaryService(IOptions<CloudinarySettings> options)
        {
            var settings = options.Value;
            var cloudName = settings.CloudName
                ?? throw new InvalidOperationException($"{CloudinarySettings.SectionName}:{nameof(CloudinarySettings.CloudName)} is required.");
            var apiKey = settings.ApiKey
                ?? throw new InvalidOperationException($"{CloudinarySettings.SectionName}:{nameof(CloudinarySettings.ApiKey)} is required.");
            var apiSecret = settings.ApiSecret
                ?? throw new InvalidOperationException($"{CloudinarySettings.SectionName}:{nameof(CloudinarySettings.ApiSecret)} is required.");

            var account = new Account(cloudName, apiKey, apiSecret);
            _cloudinary = new Cloudinary(account);
        }

        public Task<string> UploadQuizThumbnailAsync(FileUpload file, CancellationToken cancellationToken = default) =>
            UploadImageAsync(file, QUIZ_THUMBNAILS_FOLDER, cancellationToken);

        public Task<string> UploadUserAvatarAsync(FileUpload file, CancellationToken cancellationToken = default) =>
            UploadImageAsync(file, USER_AVATARS_FOLDER, cancellationToken);

        public Task<string> UploadQuestionImageAsync(FileUpload file, CancellationToken cancellationToken = default) =>
            UploadImageAsync(file, QUESTION_IMAGES_FOLDER, cancellationToken);

        private async Task<string> UploadImageAsync(FileUpload file, string folder, CancellationToken cancellationToken)
        {
            if (file.Length == 0)
            {
                throw new BadRequestException("No file uploaded");
            }

            var uploadParams = new ImageUploadParams
            {
                File = new FileDescription(file.FileName, file.Content),
                Folder = folder,
                UseFilename = true,
                UniqueFilename = true,
                Transformation = new Transformation()
                    .Quality("auto")
                    .FetchFormat("auto")
            };

            var uploadResult = await _cloudinary.UploadAsync(uploadParams, cancellationToken);
            return uploadResult.SecureUrl?.ToString()
                ?? throw new InvalidOperationException("Cloudinary did not return an image URL.");
        }

        private async Task<string> DestroyImageAsync(string publicId)
        {
            var destroyParams = new DeletionParams(publicId);
            var result = await _cloudinary.DestroyAsync(destroyParams);
            return result.Result
                ?? throw new InvalidOperationException("Cloudinary did not return a deletion result.");
        }

        public Task<string> DestroyThumbnailAsync(string publicId, CancellationToken cancellationToken = default) =>
            DestroyImageAsync($"{QUIZ_THUMBNAILS_FOLDER}/{publicId}");

        public async Task<string> DestroyAvatarAsync(string publicId, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();
            var result = await DestroyImageAsync($"{USER_AVATARS_FOLDER}/{publicId}");
            return result is "ok" or "not found"
                ? result
                : throw new InvalidOperationException("Cloudinary could not delete the avatar image.");
        }

        public Task<string> DestroyQuestionImageAsync(string publicId, CancellationToken cancellationToken = default) =>
            DestroyImageAsync($"{QUESTION_IMAGES_FOLDER}/{publicId}");

    }
}
