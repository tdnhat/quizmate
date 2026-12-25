using System.ComponentModel.DataAnnotations;

namespace QuizMate.Contracts.AiChat.Requests;

public sealed class ApplyAiProposalRequest
{
    [Range(1, int.MaxValue)]
    public int? QuizId { get; set; }

    public uint? ExpectedDraftVersion { get; set; }

    public string? Action { get; set; }

    public List<int>? QuestionIndices { get; set; }
}
