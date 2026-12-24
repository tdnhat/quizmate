using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.AiChat.Requests;

public sealed class SendAiMessageRequest
{
    [Required]
    [MinLength(1)]
    [MaxLength(32000)]
    public string Content { get; set; } = string.Empty;

    [MaxLength(12000)]
    public string? SourceText { get; set; }

    public bool RequestProposal { get; set; }

    [Range(1, 20)]
    public int? QuestionCount { get; set; }

    public List<string>? QuestionTypes { get; set; }

    public List<string>? CognitiveLevels { get; set; }

    public bool IncludeExplanations { get; set; } = true;
}
