using System.Text.Json;
using System.Text.RegularExpressions;
using Amazon;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using QuizMate.Application.Interfaces;

namespace QuizMate.Infrastructure.Services
{
    /// <summary>
    /// Stores images in an S3-compatible bucket (MinIO in the docker-compose dev stack).
    /// Objects are written as "{folder}/{publicId}.{ext}" and served from S3:PublicBaseUrl.
    /// </summary>
    public class S3ImageStorageService : ICloudinaryService, IDisposable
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

        public static readonly string[] RequiredSettings =
        {
            "S3:ServiceUrl", "S3:Bucket", "S3:PublicBaseUrl", "S3:AccessKey", "S3:SecretKey",
        };

        private readonly IAmazonS3 _s3;
        private readonly string _bucket;
        private readonly string _publicBaseUrl;
        private readonly ILogger<S3ImageStorageService> _logger;

        public S3ImageStorageService(IConfiguration configuration, ILogger<S3ImageStorageService> logger)
        {
            _logger = logger;
            _bucket = configuration["S3:Bucket"]!;
            _publicBaseUrl = configuration["S3:PublicBaseUrl"]!.TrimEnd('/');

            var config = new AmazonS3Config
            {
                ServiceURL = configuration["S3:ServiceUrl"],
                ForcePathStyle = true, // MinIO serves buckets as http://host:9000/{bucket}
                AuthenticationRegion = configuration["S3:Region"] ?? "us-east-1",
                // Only send checksums when the operation requires them (S3-compatible servers vary)
                RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
                ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED,
            };
            _s3 = new AmazonS3Client(
                new BasicAWSCredentials(configuration["S3:AccessKey"], configuration["S3:SecretKey"]),
                config);
        }

        public Task<string> UploadQuizThumbnailAsync(IFormFile file) => UploadAsync(file, QUIZ_THUMBNAILS_FOLDER);
        public Task<string> UploadUserAvatarAsync(IFormFile file) => UploadAsync(file, USER_AVATARS_FOLDER);
        public Task<string> UploadQuestionImageAsync(IFormFile file) => UploadAsync(file, QUESTION_IMAGES_FOLDER);

        public Task<string> DestroyThumbnailAsync(string publicId) => DeleteAsync(QUIZ_THUMBNAILS_FOLDER, publicId);
        public Task<string> DestroyAvatarAsync(string publicId) => DeleteAsync(USER_AVATARS_FOLDER, publicId);
        public Task<string> DestroyQuestionImageAsync(string publicId) => DeleteAsync(QUESTION_IMAGES_FOLDER, publicId);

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

        private async Task<string> UploadAsync(IFormFile file, string folder)
        {
            if (file == null || file.Length == 0)
                throw new ArgumentException("No file uploaded");
            if (file.Length > MAX_FILE_SIZE_BYTES)
                throw new ArgumentException("File is too large (max 5 MB)");

            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!ContentTypes.TryGetValue(extension, out var contentType))
                throw new ArgumentException("Unsupported image type");

            // The object name (without extension) doubles as the "public id" used by the destroy endpoints.
            var key = $"{folder}/{Guid.NewGuid():N}{extension}";

            await using var stream = file.OpenReadStream();
            await _s3.PutObjectAsync(new PutObjectRequest
            {
                BucketName = _bucket,
                Key = key,
                InputStream = stream,
                ContentType = contentType,
            });

            return $"{_publicBaseUrl}/{key}";
        }

        private async Task<string> DeleteAsync(string folder, string publicId)
        {
            if (string.IsNullOrWhiteSpace(publicId) || !SafePublicId.IsMatch(publicId))
                return "invalid";

            var listing = await _s3.ListObjectsV2Async(new ListObjectsV2Request
            {
                BucketName = _bucket,
                Prefix = $"{folder}/{publicId}.",
            });

            var keys = listing.S3Objects ?? new List<S3Object>();
            foreach (var obj in keys)
            {
                await _s3.DeleteObjectAsync(_bucket, obj.Key);
            }
            return keys.Count > 0 ? "ok" : "not found";
        }

        public void Dispose() => _s3.Dispose();
    }
}
