using System.Text.RegularExpressions;
using QuizMate.Api.Interfaces;

namespace QuizMate.Api.Services
{
    /// <summary>
    /// Stores images on the local file system and serves them from /uploads.
    /// Used for local development so the API does not depend on Cloudinary.
    /// </summary>
    public class LocalImageStorageService : ICloudinaryService
    {
        public const string RequestPath = "/uploads";

        private const string QUIZ_THUMBNAILS_FOLDER = "thumbnails";
        private const string USER_AVATARS_FOLDER = "avatars";
        private const string QUESTION_IMAGES_FOLDER = "questions";
        private const long MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

        private static readonly HashSet<string> AllowedExtensions =
            new(StringComparer.OrdinalIgnoreCase) { ".jpg", ".jpeg", ".png", ".gif", ".webp" };
        private static readonly Regex SafePublicId = new("^[A-Za-z0-9_-]+$", RegexOptions.Compiled);

        private readonly string _rootPath;
        private readonly string _publicBaseUrl;

        public LocalImageStorageService(IConfiguration configuration)
        {
            _rootPath = GetRootPath(configuration);
            _publicBaseUrl = (configuration["ImageStorage:PublicBaseUrl"] ?? "http://localhost:5118").TrimEnd('/');
        }

        public static string GetRootPath(IConfiguration configuration)
        {
            var path = configuration["ImageStorage:LocalPath"];
            return Path.GetFullPath(string.IsNullOrWhiteSpace(path) ? "uploads" : path);
        }

        public Task<string> UploadQuizThumbnailAsync(IFormFile file) => SaveAsync(file, QUIZ_THUMBNAILS_FOLDER);
        public Task<string> UploadUserAvatarAsync(IFormFile file) => SaveAsync(file, USER_AVATARS_FOLDER);
        public Task<string> UploadQuestionImageAsync(IFormFile file) => SaveAsync(file, QUESTION_IMAGES_FOLDER);

        public Task<string> DestroyThumbnailAsync(string publicId) => Task.FromResult(Delete(QUIZ_THUMBNAILS_FOLDER, publicId));
        public Task<string> DestroyAvatarAsync(string publicId) => Task.FromResult(Delete(USER_AVATARS_FOLDER, publicId));
        public Task<string> DestroyQuestionImageAsync(string publicId) => Task.FromResult(Delete(QUESTION_IMAGES_FOLDER, publicId));

        private async Task<string> SaveAsync(IFormFile file, string folder)
        {
            if (file == null || file.Length == 0)
                throw new ArgumentException("No file uploaded");
            if (file.Length > MAX_FILE_SIZE_BYTES)
                throw new ArgumentException("File is too large (max 5 MB)");

            var extension = Path.GetExtension(file.FileName);
            if (!AllowedExtensions.Contains(extension))
                throw new ArgumentException("Unsupported image type");

            var directory = Path.Combine(_rootPath, folder);
            Directory.CreateDirectory(directory);

            // The file name doubles as the "public id" used by the destroy endpoints.
            var fileName = $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
            await using (var stream = File.Create(Path.Combine(directory, fileName)))
            {
                await file.CopyToAsync(stream);
            }

            return $"{_publicBaseUrl}{RequestPath}/{folder}/{fileName}";
        }

        private string Delete(string folder, string publicId)
        {
            if (string.IsNullOrWhiteSpace(publicId) || !SafePublicId.IsMatch(publicId))
                return "invalid";

            var directory = Path.Combine(_rootPath, folder);
            if (!Directory.Exists(directory))
                return "not found";

            var deleted = false;
            foreach (var path in Directory.EnumerateFiles(directory, publicId + ".*"))
            {
                if (Path.GetFileNameWithoutExtension(path) == publicId)
                {
                    File.Delete(path);
                    deleted = true;
                }
            }
            return deleted ? "ok" : "not found";
        }
    }
}
