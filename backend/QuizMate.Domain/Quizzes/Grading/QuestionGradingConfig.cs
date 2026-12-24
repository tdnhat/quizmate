using System.Text.Json;
using QuizMate.Domain.Exceptions;

namespace QuizMate.Domain.Quizzes.Grading
{
    internal sealed record QuestionGradingConfig(
        bool CaseSensitive = false,
        bool TrimWhitespace = true,
        bool AllowPartialCredit = false,
        bool CodeInput = false)
    {
        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            PropertyNameCaseInsensitive = true,
        };

        public StringComparison TextComparison =>
            CaseSensitive ? StringComparison.Ordinal : StringComparison.OrdinalIgnoreCase;

        public string NormalizeText(string? value)
        {
            var text = value ?? string.Empty;
            return TrimWhitespace
                ? string.Join(' ', text.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries))
                : text;
        }

        public static string? NormalizeAndValidate(string? json)
        {
            if (string.IsNullOrWhiteSpace(json))
            {
                return null;
            }

            var trimmed = json.Trim();
            try
            {
                using var document = JsonDocument.Parse(trimmed);
                if (document.RootElement.ValueKind != JsonValueKind.Object)
                {
                    throw new BadRequestException("GradingConfig must be a valid JSON object.");
                }

                JsonSerializer.Deserialize<QuestionGradingConfig>(trimmed, JsonOptions);
            }
            catch (JsonException)
            {
                throw new BadRequestException("GradingConfig must be a valid JSON object.");
            }

            return trimmed;
        }

        public static QuestionGradingConfig Parse(string? json)
        {
            if (string.IsNullOrWhiteSpace(json))
            {
                return new QuestionGradingConfig();
            }

            try
            {
                return JsonSerializer.Deserialize<QuestionGradingConfig>(json, JsonOptions)
                    ?? new QuestionGradingConfig();
            }
            catch (JsonException)
            {
                return new QuestionGradingConfig();
            }
        }
    }
}
