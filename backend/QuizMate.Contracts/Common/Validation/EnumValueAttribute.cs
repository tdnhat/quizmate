using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.Common.Validation
{
    /// <summary>
    /// Requires a string to name a member of <see cref="EnumType"/> exactly (case-sensitive), as
    /// <c>EnumValues.Parse</c> does in Application. Null, empty and whitespace pass: pair with
    /// <see cref="RequiredAttribute"/> when the value is mandatory, and let Application apply its default otherwise.
    /// </summary>
    [AttributeUsage(AttributeTargets.Property | AttributeTargets.Field | AttributeTargets.Parameter)]
    public sealed class EnumValueAttribute : ValidationAttribute
    {
        public EnumValueAttribute(Type enumType, string subject)
        {
            if (!enumType.IsEnum)
            {
                throw new ArgumentException($"{enumType.Name} is not an enum.", nameof(enumType));
            }

            EnumType = enumType;
            Subject = subject;
        }

        public Type EnumType { get; }

        /// <summary>How the message names the value, for example "A question type".</summary>
        public string Subject { get; }

        protected override ValidationResult? IsValid(object? value, ValidationContext validationContext)
        {
            if (value is not string text || string.IsNullOrWhiteSpace(text))
            {
                return ValidationResult.Success;
            }

            var names = Enum.GetNames(EnumType);
            if (names.Contains(text, StringComparer.Ordinal))
            {
                return ValidationResult.Success;
            }

            var memberNames = validationContext.MemberName is { } memberName ? new[] { memberName } : null;
            return new ValidationResult($"{Subject} must be one of: {string.Join(", ", names)}.", memberNames);
        }
    }
}
