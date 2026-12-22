using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.AiChat.Requests;

public sealed class CreateAiConversationRequest
{
    [Required]
    public string Mode { get; set; } = string.Empty;

    [MaxLength(200)]
    public string? Title { get; set; }

    [Range(1, int.MaxValue)]
    public int? QuizId { get; set; }

    [Range(1, int.MaxValue)]
    public int? TopicId { get; set; }

    [Range(1, int.MaxValue)]
    public int? ResultId { get; set; }

    [Range(1, int.MaxValue)]
    public int? MistakeEntryId { get; set; }
}
