using System.Text.Json;

namespace QuizMate.Domain.Quizzes.Grading
{
    /// <summary>The JSON the graders store with each submitted answer, read back by reports.</summary>
    public static class SubmittedAnswerPayload
    {
        private const string SelectedAnswerIdsProperty = "selectedAnswerIds";

        internal static string WriteSelectedAnswerIds(IEnumerable<int> selectedAnswerIds) =>
            JsonSerializer.Serialize(new Dictionary<string, IEnumerable<int>> { [SelectedAnswerIdsProperty] = selectedAnswerIds });

        /// <summary>The options picked in a multiple-choice payload; empty for any other payload.</summary>
        public static IReadOnlyList<int> ReadSelectedAnswerIds(string payload)
        {
            using var document = JsonDocument.Parse(payload);
            if (!document.RootElement.TryGetProperty(SelectedAnswerIdsProperty, out var selected)
                || selected.ValueKind != JsonValueKind.Array)
            {
                return [];
            }

            return selected.EnumerateArray()
                .Where(element => element.ValueKind == JsonValueKind.Number)
                .Select(element => element.GetInt32())
                .ToList();
        }
    }
}
