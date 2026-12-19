using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using QuizMate.Contracts.Results.Requests;

namespace QuizMate.Application.Results
{
    internal static class ResultSubmissionFingerprint
    {
        public static string Compute(SubmitResultRequest request)
        {
            var normalizedAnswers = (request.ResultAnswers ?? [])
                .OrderBy(answer => answer.QuestionId)
                .Select(answer => new
                {
                    answer.QuestionId,
                    answer.AnswerId,
                    SelectedAnswerIds = (answer.SelectedAnswerIds ?? [])
                        .OrderBy(id => id)
                        .ToArray(),
                    TextAnswer = answer.TextAnswer?.Trim() ?? string.Empty,
                    MatchingPairs = (answer.MatchingPairs ?? [])
                        .Select(pair => new
                        {
                            pair.AnswerId,
                            MatchedText = pair.MatchedText?.Trim() ?? string.Empty,
                        })
                        .OrderBy(pair => pair.AnswerId)
                        .ThenBy(pair => pair.MatchedText, StringComparer.Ordinal)
                        .ToArray(),
                    OrderedAnswerIds = (answer.OrderedAnswerIds ?? []).ToArray(),
                })
                .ToArray();

            var canonical = new
            {
                request.QuizId,
                request.PublishedId,
                Source = request.Source.ToString(),
                request.AssignmentId,
                request.RetryOfResultId,
                request.ExpectedAttemptCount,
                request.TimeTaken,
                Answers = normalizedAnswers,
            };

            var bytes = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(canonical));
            return Convert.ToHexString(SHA256.HashData(bytes)).ToLowerInvariant();
        }
    }
}
