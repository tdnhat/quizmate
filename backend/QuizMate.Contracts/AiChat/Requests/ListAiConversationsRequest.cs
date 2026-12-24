using System.ComponentModel.DataAnnotations;
using QuizMate.Contracts.Common;

namespace QuizMate.Contracts.AiChat.Requests;

public sealed class ListAiConversationsRequest : PagingRequest
{
    public string? Mode { get; set; }

    [Range(1, int.MaxValue)]
    public int? QuizId { get; set; }

    public bool IncludeArchived { get; set; }
}
