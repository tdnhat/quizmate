using QuizMate.Application.Abstractions;

namespace QuizMate.Api.Extensions;

internal static class FormFileExtensions
{
    public static FileUpload? ToFileUpload(this IFormFile? file) =>
        file is null || file.Length == 0
            ? null
            : new FileUpload(file.OpenReadStream(), file.FileName, file.ContentType ?? string.Empty, file.Length);
}
