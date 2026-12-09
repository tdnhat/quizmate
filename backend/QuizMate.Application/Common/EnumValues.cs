using QuizMate.Domain.Exceptions;

namespace QuizMate.Application.Common
{
    /// <summary>Reads enum values that Contracts carry as strings: the member name, matched exactly.</summary>
    public static class EnumValues
    {
        /// <summary>
        /// The member named <paramref name="value"/>, or a <see cref="BadRequestException"/> that lists the names.
        /// <paramref name="subject"/> opens the message, such as "A quiz difficulty".
        /// </summary>
        public static TEnum Parse<TEnum>(string? value, string subject) where TEnum : struct, Enum =>
            TryParse<TEnum>(value, out var parsed)
                ? parsed
                : throw new BadRequestException($"{subject} must be one of: {string.Join(", ", Enum.GetNames<TEnum>())}.");

        /// <summary>
        /// Whether <paramref name="value"/> is a member name. Unlike <see cref="Enum.TryParse{TEnum}(string?, out TEnum)"/>,
        /// numbers and other casing are rejected, so only the stored names get through.
        /// </summary>
        public static bool TryParse<TEnum>(string? value, out TEnum parsed) where TEnum : struct, Enum
        {
            parsed = default;
            return value != null && Enum.GetNames<TEnum>().Contains(value) && Enum.TryParse(value, out parsed);
        }
    }
}
