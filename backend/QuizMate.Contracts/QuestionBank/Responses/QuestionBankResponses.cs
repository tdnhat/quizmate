using System.Linq.Expressions;
using QuizMate.Domain.QuestionBank.Entities;

namespace QuizMate.Contracts.QuestionBank.Responses
{
    public sealed class QuestionBankItemResponse
    {
        public int Id { get; set; }
        public int OwnerId { get; set; }
        public string OwnerDisplayName { get; set; } = string.Empty;
        public bool IsPublic { get; set; }
        public int SubjectId { get; set; }
        public string SubjectName { get; set; } = string.Empty;
        public int? TopicId { get; set; }
        public string? TopicName { get; set; }
        public string CognitiveLevel { get; set; } = string.Empty;
        public string QuestionType { get; set; } = string.Empty;
        public string ContentFormat { get; set; } = string.Empty;
        public string Text { get; set; } = string.Empty;
        public int Points { get; set; }
        public int? TimeLimitSeconds { get; set; }
        public string? ImageUrl { get; set; }
        public string? AudioUrl { get; set; }
        public string? Explanation { get; set; }
        public string? GradingConfig { get; set; }
        public List<string> Tags { get; set; } = [];
        public uint Version { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public List<QuestionBankAnswerResponse> Answers { get; set; } = [];

        public static Expression<Func<QuestionBankItem, QuestionBankItemResponse>> GetSelection() =>
            bankItem => new QuestionBankItemResponse
            {
                Id = bankItem.Id,
                OwnerId = bankItem.OwnerId,
                OwnerDisplayName = bankItem.Owner.DisplayName,
                IsPublic = bankItem.IsPublic,
                SubjectId = bankItem.SubjectId,
                SubjectName = bankItem.Subject.Name,
                TopicId = bankItem.TopicId,
                TopicName = bankItem.Topic != null ? bankItem.Topic.Name : null,
                CognitiveLevel = bankItem.CognitiveLevel.ToString(),
                QuestionType = bankItem.QuestionType.ToString(),
                ContentFormat = bankItem.ContentFormat.ToString(),
                Text = bankItem.Text,
                Points = bankItem.Points,
                TimeLimitSeconds = bankItem.TimeLimitSeconds,
                ImageUrl = bankItem.ImageUrl,
                AudioUrl = bankItem.AudioUrl,
                Explanation = bankItem.Explanation,
                GradingConfig = bankItem.GradingConfig,
                Tags = bankItem.Tags,
                Version = bankItem.Version,
                CreatedAt = bankItem.CreatedAt,
                UpdatedAt = bankItem.UpdatedAt,
                Answers = bankItem.Answers
                    .OrderBy(answer => answer.Index)
                    .Select(answer => new QuestionBankAnswerResponse
                    {
                        Id = answer.Id,
                        Text = answer.Text,
                        MatchText = answer.MatchText,
                        OrderIndex = answer.OrderIndex,
                        IsCorrect = answer.IsCorrect,
                        Explanation = answer.Explanation,
                    })
                    .ToList(),
            };
    }

    public sealed class QuestionBankAnswerResponse
    {
        public int Id { get; set; }
        public string Text { get; set; } = string.Empty;
        public string? MatchText { get; set; }
        public int? OrderIndex { get; set; }
        public bool IsCorrect { get; set; }
        public string? Explanation { get; set; }
    }
}
