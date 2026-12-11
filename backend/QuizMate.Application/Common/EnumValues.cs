using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Common
{
    public static class EnumValues
    {
        public static TEnum Parse<TEnum>(string? value, string subject) where TEnum : struct, Enum =>
            TryParse<TEnum>(value, out var parsed)
                ? parsed
                : throw new BadRequestException($"{subject} must be one of: {string.Join(", ", Enum.GetNames<TEnum>())}.");

        public static bool TryParse<TEnum>(string? value, out TEnum parsed) where TEnum : struct, Enum
        {
            parsed = default;
            return value != null && Enum.GetNames<TEnum>().Contains(value) && Enum.TryParse(value, out parsed);
        }
    }
}
