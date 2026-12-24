using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.AiChat.Requests;

public sealed class RenameAiConversationRequest
{
    [Required]
    [MinLength(1)]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;
}
