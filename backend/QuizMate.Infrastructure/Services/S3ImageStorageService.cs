using System.Text.Json;
using System.Text.RegularExpressions;
using Amazon;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.Extensions.Options;
using QuizMate.Application.Abstractions;
using QuizMate.Application.Interfaces;
using QuizMate.Domain.Exceptions;
using QuizMate.Infrastructure.Settings;

namespace QuizMate.Infrastructure.Services
{
    /// <summary>
    /// Stores images in an S3-compatible bucket (MinIO in the docker-compose dev stack).
    /// Objects are written as "{folder}/{publicId}.{ext}" and served from S3:PublicBaseUrl.
    /// </summary>
    public class S3ImageStorageService : IImageStorage, IDisposable
    {
        private const string QUIZ_THUMBNAILS_FOLDER = "thumbnails";
        private const string USER_AVATARS_FOLDER = "avatars";
        private const string QUESTION_IMAGES_FOLDER = "questions";
        private const long MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

        private static readonly Dictionary<string, string> ContentTypes = new(StringComparer.OrdinalIgnoreCase)
        {
            [".jpg"] = "image/jpeg",
            [".jpeg"] = "image/jpeg",
            [".png"] = "image/png",
            [".gif"] = "image/gif",
            [".webp"] = "image/webp",
        };
        private static readonly Regex SafePublicId = new("^[A-Za-z0-9_-]+$", RegexOptions.Compiled);

        private readonly IAmazonS3 _s3;
        private readonly string _bucket;
        private readonly string _publicBaseUrl;
        private readonly ILogger<S3ImageStorageService> _logger;

        public S3ImageStorageService(IOptions<S3Settings> options, ILogger<S3ImageStorageService> logger)
        {
            var settings = options.Value;
            _logger = logger;
            _bucket = settings.Bucket!;
            _publicBaseUrl = settings.PublicBaseUrl!.TrimEnd('/');

            var config = new AmazonS3Config
            {
                ServiceURL = settings.ServiceUrl,
                ForcePathStyle = true, // MinIO serves buckets as http://host:9000/{bucket}
                AuthenticationRegion = settings.Region,
                // Only send checksums when the operation requires them (S3-compatible servers vary)
                RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
                ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED,
            };
            _s3 = new AmazonS3Client(
                new BasicAWSCredentials(settings.AccessKey, settings.SecretKey),
                config);
        }

        public Task<string> UploadQuizThumbnailAsync(FileUpload file, CancellationToken cancellationToken = default) =>
            UploadAsync(file, QUIZ_THUMBNAILS_FOLDER, cancellationToken);
        public Task<string> UploadUserAvatarAsync(FileUpload file, CancellationToken cancellationToken = default) =>
            UploadAsync(file, USER_AVATARS_FOLDER, cancellationToken);
        public Task<string> UploadQuestionImageAsync(FileUpload file, CancellationToken cancellationToken = default) =>
            UploadAsync(file, QUESTION_IMAGES_FOLDER, cancellationToken);

        public Task<string> DestroyThumbnailAsync(string publicId, CancellationToken cancellationToken = default) =>
            DeleteAsync(QUIZ_THUMBNAILS_FOLDER, publicId, cancellationToken);
        public async Task<string> DestroyAvatarAsync(string publicId, CancellationToken cancellationToken = default)
        {
            var result = await DeleteAsync(USER_AVATARS_FOLDER, publicId, cancellationToken);
            return result == "invalid"
                ? throw new ArgumentException("Invalid avatar image public ID.", nameof(publicId))
                : result;
        }
        public Task<string> DestroyQuestionImageAsync(string publicId, CancellationToken cancellationToken = default) =>
            DeleteAsync(QUESTION_IMAGES_FOLDER, publicId, cancellationToken);

        /// <summary>
        /// Creates the bucket if needed and makes its objects publicly readable.
        /// Meant for the local MinIO dev stack (S3:CreateBucket=true); retries while MinIO starts.
        /// </summary>
        public async Task EnsureBucketAsync(CancellationToken cancellationToken = default)
        {
            for (var attempt = 1; ; attempt++)
            {
                try
                {
                    if (!await BucketExistsAsync(cancellationToken))
                    {
                        await _s3.PutBucketAsync(new PutBucketRequest { BucketName = _bucket }, cancellationToken);
                        _logger.LogInformation("Created bucket {Bucket}", _bucket);
                    }

                    var policy = JsonSerializer.Serialize(new
                    {
                        Version = "2012-10-17",
                        Statement = new[]
                        {
                            new
                            {
                                Effect = "Allow",
                                Principal = new { AWS = new[] { "*" } },
                                Action = new[] { "s3:GetObject" },
                                Resource = new[] { $"arn:aws:s3:::{_bucket}/*" },
                            },
                        },
                    });
                    await _s3.PutBucketPolicyAsync(
                        new PutBucketPolicyRequest { BucketName = _bucket, Policy = policy }, cancellationToken);
                    return;
                }
                catch (Exception ex) when (attempt < 15 && ex is AmazonServiceException or HttpRequestException)
                {
                    _logger.LogWarning("Object storage not ready ({Message}), retrying...", ex.Message);
                    await Task.Delay(TimeSpan.FromSeconds(2), cancellationToken);
                }
            }
        }

        private async Task<bool> BucketExistsAsync(CancellationToken cancellationToken)
        {
            var buckets = await _s3.ListBucketsAsync(cancellationToken);
            return buckets.Buckets?.Any(b => b.BucketName == _bucket) == true;
        }

        private async Task<string> UploadAsync(FileUpload file, string folder, CancellationToken cancellationToken)
        {
            if (file == null || file.Length == 0)
                throw new BadRequestException("No file uploaded");
            if (file.Length > MAX_FILE_SIZE_BYTES)
                throw new BadRequestException("File is too large (max 5 MB)");

            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!ContentTypes.TryGetValue(extension, out var contentType))
                throw new BadRequestException("Unsupported image type");

            // The object name (without extension) doubles as the "public id" used by the destroy endpoints.
            var key = $"{folder}/{Guid.NewGuid():N}{extension}";

            await _s3.PutObjectAsync(new PutObjectRequest
            {
                BucketName = _bucket,
                Key = key,
                InputStream = file.Content,
                AutoCloseStream = false,
                ContentType = contentType,
            }, cancellationToken);

            return $"{_publicBaseUrl}/{key}";
        }

        private async Task<string> DeleteAsync(string folder, string publicId, CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(publicId) || !SafePublicId.IsMatch(publicId))
                return "invalid";

            var listing = await _s3.ListObjectsV2Async(new ListObjectsV2Request
            {
                BucketName = _bucket,
                Prefix = $"{folder}/{publicId}.",
            }, cancellationToken);

            var keys = listing.S3Objects ?? new List<S3Object>();
            foreach (var obj in keys)
            {
                await _s3.DeleteObjectAsync(_bucket, obj.Key, cancellationToken);
            }
            return keys.Count > 0 ? "ok" : "not found";
        }

        public void Dispose() => _s3.Dispose();
    }
}
