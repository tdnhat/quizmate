using System.Text.Json;

namespace QuizMate.Domain.Results.Grading
{
    internal sealed record QuestionGradingConfig(
        bool CaseSensitive = false,
        bool TrimWhitespace = true,
        bool AllowPartialCredit = false)
    {
        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            PropertyNameCaseInsensitive = true,
        };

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
