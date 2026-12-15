using QuizMate.Application.Abstractions;

namespace QuizMate.Application.Common
{
    internal static class ImageFileValidator
    {
        /// <summary>The largest image any upload endpoint accepts.</summary>
        public const long MaxImageBytes = 5 * 1024 * 1024;

        public const string TooLargeMessage = "Images must be 5 MB or smaller.";

        public static bool IsWithinSizeLimit(FileUpload file) => file.Length <= MaxImageBytes;

        public static async Task<bool> IsSupportedImageAsync(FileUpload file, CancellationToken cancellationToken)
        {
            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            var header = new byte[16];
            var read = await file.Content.ReadAtLeastAsync(header, header.Length, throwOnEndOfStream: false, cancellationToken: cancellationToken);
            if (file.Content.CanSeek)
            {
                file.Content.Position = 0;
            }
            return read == header.Length && MatchesImageFormat(header, extension);
        }

        private static bool MatchesImageFormat(ReadOnlySpan<byte> header, string extension) => extension switch
        {
            ".jpg" or ".jpeg" => header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF,
            ".png" => header.StartsWith(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13 })
                && header[12..].SequenceEqual("IHDR"u8),
            ".gif" => header.StartsWith("GIF87a"u8) || header.StartsWith("GIF89a"u8),
            ".webp" => header.StartsWith("RIFF"u8) && header[8..12].SequenceEqual("WEBP"u8)
                && (header[12..].SequenceEqual("VP8 "u8) || header[12..].SequenceEqual("VP8L"u8) || header[12..].SequenceEqual("VP8X"u8)),
            _ => false,
        };
    }
}
