using QuizMate.Application.Abstractions;
using QuizMate.Domain.Exceptions;
using SkiaSharp;

namespace QuizMate.Infrastructure.Services
{
    internal static class AvatarEncoder
    {
        private const int MaxSide = 512;
        private const long MaxPixels = 24_000_000;

        public static FileUpload Encode(Stream input)
        {
            using var codec = SKCodec.Create(input) ?? throw new BadRequestException("Invalid avatar image.");
            var info = codec.Info;
            if (info.Width <= 0 || info.Height <= 0 || (long)info.Width * info.Height > MaxPixels)
            {
                throw new BadRequestException("Avatar dimensions exceed the supported limit.");
            }

            var scale = Math.Min(1f, (float)MaxSide / Math.Max(info.Width, info.Height));
            var decoded = codec.GetScaledDimensions(scale);
            using var source = new SKBitmap(decoded.Width, decoded.Height, SKColorType.Rgba8888, SKAlphaType.Premul);
            if (codec.GetPixels(source.Info, source.GetPixels()) != SKCodecResult.Success)
            {
                throw new BadRequestException("Invalid avatar image.");
            }

            var width = Math.Max(1, (int)Math.Round(info.Width * scale));
            var height = Math.Max(1, (int)Math.Round(info.Height * scale));
            var origin = codec.EncodedOrigin;
            var swap = origin is SKEncodedOrigin.LeftTop or SKEncodedOrigin.RightTop
                or SKEncodedOrigin.RightBottom or SKEncodedOrigin.LeftBottom;
            using var target = new SKBitmap(swap ? height : width, swap ? width : height);
            using (var canvas = new SKCanvas(target))
            {
                canvas.Clear(SKColors.Transparent);
                canvas.Translate(target.Width / 2f, target.Height / 2f);
                canvas.RotateDegrees(origin switch
                {
                    SKEncodedOrigin.BottomRight or SKEncodedOrigin.BottomLeft => 180,
                    SKEncodedOrigin.RightTop or SKEncodedOrigin.RightBottom => 90,
                    SKEncodedOrigin.LeftBottom or SKEncodedOrigin.LeftTop => -90,
                    _ => 0,
                });
                if (origin is SKEncodedOrigin.TopRight or SKEncodedOrigin.BottomLeft
                    or SKEncodedOrigin.LeftTop or SKEncodedOrigin.RightBottom)
                {
                    canvas.Scale(-1, 1);
                }
                using var image = SKImage.FromBitmap(source);
                canvas.DrawImage(image, SKRect.Create(-width / 2f, -height / 2f, width, height),
                    new SKSamplingOptions(SKFilterMode.Linear));
            }

            using var encoded = target.Encode(SKEncodedImageFormat.Webp, 85)
                ?? throw new BadRequestException("Could not encode avatar.");
            var content = new MemoryStream(encoded.ToArray(), writable: false);
            return new FileUpload(content, "avatar.webp", "image/webp", content.Length);
        }
    }
}
